<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/InventoryModel.php';
require_once __DIR__ . '/models/CommerceModel.php';

AuthMiddleware::requireMethod('POST');
$userId = AuthMiddleware::requireAuth();
AuthMiddleware::checkCSRF();

$data = getRequestData();
$shippingAddress = sanitizeText((string)($data['shipping_address'] ?? ''));
$paymentMethod = trim((string)($data['payment_method'] ?? ''));
$couponCode = strtoupper(trim((string)($data['coupon_code'] ?? '')));
$gstRequested = filter_var($data['gst_requested'] ?? false, FILTER_VALIDATE_BOOLEAN);
$buyerGstin = strtoupper(trim((string)($data['buyer_gstin'] ?? '')));
$buyerBusinessName = sanitizeText((string)($data['buyer_business_name'] ?? ''));
$buyerRegisteredAddress = sanitizeText((string)($data['buyer_registered_address'] ?? ''));
$buyerStateCode = trim((string)($data['buyer_state_code'] ?? ''));
$saveGstProfile = filter_var($data['save_gst_profile'] ?? false, FILTER_VALIDATE_BOOLEAN);
$emiPlanId = !empty($data['emi_plan_id']) ? (int)$data['emi_plan_id'] : null;

if ($gstRequested) {
    if (!CommerceModel::isValidGstin($buyerGstin)) {
        jsonResponse(false, 'Enter a valid 15-character business GSTIN.', [], 400);
    }
    if ($buyerBusinessName === '') {
        jsonResponse(false, 'Business name is required for a GST invoice.', [], 400);
    }
    if ($buyerStateCode === '') {
        $buyerStateCode = substr($buyerGstin, 0, 2);
    }
} elseif ($buyerStateCode !== '' && !preg_match('/^[0-9]{2}$/', $buyerStateCode)) {
    $buyerStateCode = '';
}

if ($shippingAddress === '') {
    jsonResponse(false, 'Shipping address is required.', [], 400);
}
if (!in_array($paymentMethod, ['cod', 'card', 'upi'], true)) {
    jsonResponse(false, 'Please select a valid payment method.', [], 400);
}

if ($paymentMethod === 'card') {
    $cardNumber = preg_replace('/\s+/', '', (string)($data['card_number'] ?? ''));
    $cardExpiry = trim((string)($data['card_expiry'] ?? ''));
    $cardCvv = trim((string)($data['card_cvv'] ?? ''));
    if ($cardNumber === '' || strlen($cardNumber) < 13 || strlen($cardNumber) > 19 || !ctype_digit($cardNumber)) {
        jsonResponse(false, 'Invalid card number format.', [], 400);
    }
    if (!preg_match('/^(0[1-9]|1[0-2])\/[0-9]{2}$/', $cardExpiry)) {
        jsonResponse(false, 'Invalid card expiry format. Use MM/YY.', [], 400);
    }
    if (strlen($cardCvv) < 3 || strlen($cardCvv) > 4 || !ctype_digit($cardCvv)) {
        jsonResponse(false, 'Invalid CVV format.', [], 400);
    }
}

if ($paymentMethod === 'upi') {
    $upiId = trim((string)($data['upi_id'] ?? ''));
    if ($upiId === '' || !str_contains($upiId, '@')) {
        jsonResponse(false, 'Invalid UPI ID format (e.g. name@bank).', [], 400);
    }
}

try {
    $db = getDatabaseConnection();
    $inventoryModel = new InventoryModel($db);
    $commerceModel = new CommerceModel($db);
    $db->beginTransaction();
    $inventoryModel->releaseExpiredReservations();

    $db->exec("
        INSERT INTO payment_methods (payment_method_id, method_name, is_enabled) VALUES
            (1, 'Cash On Delivery', TRUE),
            (2, 'Credit Card', TRUE),
            (3, 'UPI', TRUE)
        ON CONFLICT (payment_method_id) DO NOTHING
    ");

    $cartStmt = $db->prepare('
        SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.price,
               pv.stock_quantity, pv.reserved_quantity,
               p.product_name, p.status AS product_status
        FROM cart c
        INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE c.user_id = :uid
        FOR UPDATE OF pv
    ');
    $cartStmt->execute(['uid' => $userId]);
    $cartItems = $cartStmt->fetchAll();

    if (count($cartItems) === 0) {
        $db->rollBack();
        jsonResponse(false, 'Your cart is empty.', [], 400);
    }

    $myResStmt = $db->prepare("
        SELECT variant_id, COALESCE(SUM(quantity), 0) AS qty
        FROM inventory_reservations
        WHERE user_id = :uid AND status = 'active' AND expires_at > CURRENT_TIMESTAMP
        GROUP BY variant_id
    ");
    $myResStmt->execute(['uid' => $userId]);
    $myReservations = [];
    foreach ($myResStmt->fetchAll() as $r) {
        $myReservations[(int)$r['variant_id']] = (int)$r['qty'];
    }

    $subtotal = 0.0;
    foreach ($cartItems as $item) {
        if (strtolower((string)$item['product_status']) === 'inactive') {
            $db->rollBack();
            jsonResponse(false, "\"{$item['product_name']}\" is no longer available for purchase.", [], 400);
        }
        $qty = (int)$item['quantity'];
        $vid = (int)$item['variant_id'];
        $otherReserved = max(0, (int)$item['reserved_quantity'] - ($myReservations[$vid] ?? 0));
        $available = max(0, (int)$item['stock_quantity'] - $otherReserved);
        if ($qty > $available) {
            $db->rollBack();
            jsonResponse(false, "Stock check failed: \"{$item['product_name']}\" only has {$available} available right now.", [], 400);
        }
        $subtotal += (float)$item['price'] * $qty;
    }

    $discountAmount = 0.0;
    $appliedCoupon = null;
    if ($couponCode !== '') {
        $cRes = $commerceModel->validateCoupon($couponCode, $subtotal, $userId);
        if (!$cRes['valid']) {
            $db->rollBack();
            jsonResponse(false, $cRes['message'], [], 400);
        }
        $discountAmount = (float)$cRes['discount_amount'];
        $appliedCoupon = $cRes;
    }

    $shipCfg = $commerceModel->getShippingConfig();
    $freeThresh = (float)($shipCfg['free_shipping_threshold'] ?? 1999);
    $flatFee = (float)($shipCfg['flat_shipping_fee'] ?? 150);
    $netAfterDiscount = max(0.0, $subtotal - $discountAmount);
    $shippingCost = $netAfterDiscount >= $freeThresh ? 0.0 : $flatFee;
    $grandTotal = round($netAfterDiscount + $shippingCost, 2);

    $emiSummary = null;
    $validatedEmiPlanId = null;
    if ($paymentMethod === 'card' && $emiPlanId !== null) {
        $plan = $commerceModel->findEmiPlanById($emiPlanId, $grandTotal);
        if (!$plan) {
            $db->rollBack();
            jsonResponse(false, 'The selected EMI plan is not eligible for this order total.', [], 400);
        }
        $validatedEmiPlanId = (int)$plan['plan_id'];
        $emiSummary = [
            'plan_id' => $validatedEmiPlanId,
            'provider_name' => $plan['provider_name'],
            'provider_type' => $plan['provider_type'],
            'label' => $plan['label'],
            'tenure_months' => $plan['tenure_months'],
            'is_no_cost' => $plan['is_no_cost'],
            'annual_interest_rate' => $plan['annual_interest_rate'],
            'monthly_emi' => $plan['monthly_emi'],
            'total_interest' => $plan['total_interest'],
            'processing_fee' => $plan['processing_fee'],
            'total_payable' => $plan['total_payable'],
        ];
    }

    $paymentMethodId = match ($paymentMethod) {
        'card' => 2,
        'upi' => 3,
        default => 1,
    };
    $paymentStatus = ($paymentMethod === 'cod') ? 'Pending' : 'Completed';
    $orderStatus = ($paymentStatus === 'Completed') ? 'Processing' : 'Pending';

    $orderStmt = $db->prepare('
        INSERT INTO orders (
            user_id, total_amount, status, shipping_address, payment_method,
            coupon_code, discount_amount, shipping_cost,
            gst_requested, buyer_gstin, buyer_business_name, buyer_state_code,
            emi_plan_id, emi_summary
        ) VALUES (
            :uid, :total, :status, :address, :method,
            NULLIF(:ccode, \'\'), :disc, :ship,
            :greq, NULLIF(:bgstin, \'\'), NULLIF(:bbiz, \'\'), NULLIF(:bstate, \'\'),
            :epid, :esum::jsonb
        )
        RETURNING order_id
    ');
    $orderStmt->bindValue('uid', $userId, PDO::PARAM_INT);
    $orderStmt->bindValue('total', $grandTotal);
    $orderStmt->bindValue('status', $orderStatus);
    $orderStmt->bindValue('address', $shippingAddress);
    $orderStmt->bindValue('method', $paymentMethod);
    $orderStmt->bindValue('ccode', $appliedCoupon ? $appliedCoupon['code'] : '');
    $orderStmt->bindValue('disc', $discountAmount);
    $orderStmt->bindValue('ship', $shippingCost);
    $orderStmt->bindValue('greq', $gstRequested, PDO::PARAM_BOOL);
    $orderStmt->bindValue('bgstin', $gstRequested ? $buyerGstin : '');
    $orderStmt->bindValue('bbiz', $gstRequested ? $buyerBusinessName : '');
    $orderStmt->bindValue('bstate', $buyerStateCode);
    $orderStmt->bindValue('epid', $validatedEmiPlanId, $validatedEmiPlanId === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $orderStmt->bindValue('esum', $emiSummary ? json_encode($emiSummary, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null, $emiSummary ? PDO::PARAM_STR : PDO::PARAM_NULL);
    $orderStmt->execute();
    $orderId = (int)$orderStmt->fetchColumn();

    if ($appliedCoupon) {
        $db->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE coupon_id = :cid')
            ->execute(['cid' => (int)$appliedCoupon['coupon_id']]);
        $db->prepare('INSERT INTO coupon_usage (coupon_id, user_id, order_id, discount_applied) VALUES (:cid, :uid, :oid, :disc)')
            ->execute([
                'cid' => (int)$appliedCoupon['coupon_id'],
                'uid' => $userId,
                'oid' => $orderId,
                'disc' => $discountAmount,
            ]);
    }

    if ($gstRequested && $saveGstProfile) {
        $gAddr = $buyerRegisteredAddress !== '' ? $buyerRegisteredAddress : $shippingAddress;
        $gStateName = CommerceModel::getStateName($buyerStateCode);
        $db->prepare('
            INSERT INTO gst_details (user_id, gstin, business_name, registered_address, state_name, state_code, is_default)
            VALUES (:uid, :gstin, :biz, :addr, :sname, :scode, FALSE)
            ON CONFLICT (user_id, gstin) DO UPDATE SET
                business_name = EXCLUDED.business_name,
                registered_address = EXCLUDED.registered_address,
                state_name = EXCLUDED.state_name,
                state_code = EXCLUDED.state_code
        ')->execute([
            'uid' => $userId,
            'gstin' => $buyerGstin,
            'biz' => $buyerBusinessName,
            'addr' => $gAddr,
            'sname' => $gStateName,
            'scode' => $buyerStateCode,
        ]);
    }

    $itemStmt = $db->prepare('
        INSERT INTO order_items (order_id, variant_id, quantity, price_per_item)
        VALUES (:oid, :vid, :qty, :price)
    ');
    $stockStmt = $db->prepare('
        UPDATE product_variants SET stock_quantity = stock_quantity - :qty WHERE variant_id = :vid
    ');

    foreach ($cartItems as $item) {
        $qty = (int)$item['quantity'];
        $vid = (int)$item['variant_id'];
        $before = (int)$item['stock_quantity'];
        $after = $before - $qty;
        $itemStmt->execute([
            'oid' => $orderId,
            'vid' => $vid,
            'qty' => $qty,
            'price' => (float)$item['price'],
        ]);
        $stockStmt->execute([
            'qty' => $qty,
            'vid' => $vid,
        ]);
        $inventoryModel->recordMovement(
            $vid,
            'sale',
            -$qty,
            $before,
            $after,
            'order',
            $orderId,
            "Order #{$orderId} placed ({$paymentMethod})",
            $userId
        );
    }

    $inventoryModel->releaseUserReservations($userId, 'converted');

    $db->prepare('
        INSERT INTO payments (order_id, payment_method_id, amount, payment_status)
        VALUES (:oid, :pmid, :amount, :status)
    ')->execute([
        'oid' => $orderId,
        'pmid' => $paymentMethodId,
        'amount' => $grandTotal,
        'status' => $paymentStatus,
    ]);

    $invoice = $commerceModel->generateInvoiceForOrder($orderId);

    $db->prepare('INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (:oid, :st, :note, :uid)')
        ->execute([
            'oid' => $orderId,
            'st' => $orderStatus,
            'note' => 'Order placed via checkout.',
            'uid' => $userId,
        ]);

    $db->prepare('DELETE FROM cart WHERE user_id = :uid')->execute(['uid' => $userId]);
    $db->commit();

    createNotification(
        $userId,
        'order',
        "Order #{$orderId} confirmed",
        "Your order totalling ₹" . number_format($grandTotal, 0) . " is confirmed. Invoice {$invoice['invoice_number']} is ready.",
        "/orders/{$orderId}/invoice"
    );

    jsonResponse(true, 'Order placed successfully!', [
        'order_id' => $orderId,
        'invoice_number' => $invoice['invoice_number'] ?? null,
        'cart_count' => 0,
    ]);
} catch (PDOException $e) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Checkout error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to place order due to a database error.', [], 500);
}
