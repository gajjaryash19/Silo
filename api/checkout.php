<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod('POST');
$userId = AuthMiddleware::requireAuth();
AuthMiddleware::checkCSRF();

$data = getRequestData();
$shippingAddress = sanitizeText((string)($data['shipping_address'] ?? ''));
$paymentMethod = trim((string)($data['payment_method'] ?? ''));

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
    $db->beginTransaction();

    $db->exec("
        INSERT INTO payment_methods (payment_method_id, method_name, is_enabled) VALUES
            (1, 'Cash On Delivery', TRUE),
            (2, 'Credit Card', TRUE),
            (3, 'UPI', TRUE)
        ON CONFLICT (payment_method_id) DO NOTHING
    ");

    $cartStmt = $db->prepare('
        SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.price, pv.stock_quantity, p.product_name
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

    $subtotal = 0.0;
    foreach ($cartItems as $item) {
        $qty = (int)$item['quantity'];
        $stock = (int)$item['stock_quantity'];
        if ($qty > $stock) {
            $db->rollBack();
            jsonResponse(false, "Stock check failed: \"{$item['product_name']}\" only has {$stock} left in stock.", [], 400);
        }
        $subtotal += (float)$item['price'] * $qty;
    }

    $shippingCost = $subtotal >= 1999 ? 0.0 : 150.0;
    $grandTotal = $subtotal + $shippingCost;

    $paymentMethodId = match ($paymentMethod) {
        'card' => 2,
        'upi' => 3,
        default => 1,
    };
    $paymentStatus = ($paymentMethod === 'cod') ? 'Pending' : 'Completed';
    $orderStatus = ($paymentStatus === 'Completed') ? 'Processing' : 'Pending';

    $orderStmt = $db->prepare('
        INSERT INTO orders (user_id, total_amount, status, shipping_address, payment_method)
        VALUES (:uid, :total, :status, :address, :method)
        RETURNING order_id
    ');
    $orderStmt->execute([
        'uid' => $userId,
        'total' => $grandTotal,
        'status' => $orderStatus,
        'address' => $shippingAddress,
        'method' => $paymentMethod,
    ]);
    $orderId = (int)$orderStmt->fetchColumn();

    $itemStmt = $db->prepare('
        INSERT INTO order_items (order_id, variant_id, quantity, price_per_item)
        VALUES (:oid, :vid, :qty, :price)
    ');
    $stockStmt = $db->prepare('
        UPDATE product_variants SET stock_quantity = stock_quantity - :qty WHERE variant_id = :vid
    ');

    foreach ($cartItems as $item) {
        $itemStmt->execute([
            'oid' => $orderId,
            'vid' => (int)$item['variant_id'],
            'qty' => (int)$item['quantity'],
            'price' => (float)$item['price'],
        ]);
        $stockStmt->execute([
            'qty' => (int)$item['quantity'],
            'vid' => (int)$item['variant_id'],
        ]);
    }

    $db->prepare('
        INSERT INTO payments (order_id, payment_method_id, amount, payment_status)
        VALUES (:oid, :pmid, :amount, :status)
    ')->execute([
        'oid' => $orderId,
        'pmid' => $paymentMethodId,
        'amount' => $grandTotal,
        'status' => $paymentStatus,
    ]);

    $db->prepare('DELETE FROM cart WHERE user_id = :uid')->execute(['uid' => $userId]);
    $db->commit();

    jsonResponse(true, 'Order placed successfully!', ['order_id' => $orderId, 'cart_count' => 0]);
} catch (PDOException $e) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Checkout error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to place order due to a database error.', [], 500);
}
