<?php
declare(strict_types=1);

class CheckoutService
{
    public const GST_STATES = [
        '01' => 'Jammu & Kashmir', '02' => 'Himachal Pradesh', '03' => 'Punjab', '04' => 'Chandigarh',
        '05' => 'Uttarakhand', '06' => 'Haryana', '07' => 'Delhi', '08' => 'Rajasthan',
        '09' => 'Uttar Pradesh', '10' => 'Bihar', '11' => 'Sikkim', '12' => 'Arunachal Pradesh',
        '13' => 'Nagaland', '14' => 'Manipur', '15' => 'Mizoram', '16' => 'Tripura',
        '17' => 'Meghalaya', '18' => 'Assam', '19' => 'West Bengal', '20' => 'Jharkhand',
        '21' => 'Odisha', '22' => 'Chhattisgarh', '23' => 'Madhya Pradesh', '24' => 'Gujarat',
        '26' => 'Dadra & Nagar Haveli and Daman & Diu', '27' => 'Maharashtra', '29' => 'Karnataka',
        '30' => 'Goa', '31' => 'Lakshadweep', '32' => 'Kerala', '33' => 'Tamil Nadu',
        '34' => 'Puducherry', '35' => 'Andaman & Nicobar Islands', '36' => 'Telangana',
        '37' => 'Andhra Pradesh', '38' => 'Ladakh',
    ];

    private CommerceDao $commerce;
    private CartDao $carts;
    private InventoryDao $inventory;
    private OrderDao $orders;
    private ProductDao $products;
    private NotificationDao $notifications;

    public function __construct()
    {
        $this->commerce = new CommerceDao();
        $this->carts = new CartDao();
        $this->inventory = new InventoryDao();
        $this->orders = new OrderDao();
        $this->products = new ProductDao();
        $this->notifications = new NotificationDao();
    }

    public static function isValidGstin(string $gstin): bool
    {
        return (bool)preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/', strtoupper(trim($gstin)));
    }

    public static function getStateName(string $code): string
    {
        $padded = str_pad(trim($code), 2, '0', STR_PAD_LEFT);
        return self::GST_STATES[$padded] ?? '';
    }

    public static function currentFinancialYear(?int $timestamp = null): string
    {
        $ts = $timestamp ?? time();
        $year = (int)gmdate('Y', $ts);
        $month = (int)gmdate('n', $ts);
        $start = $month >= 4 ? $year : $year - 1;
        return sprintf('%d-%02d', $start, ($start + 1) % 100);
    }

    public static function calculateEmi(float $principal, float $annualRate, int $months, bool $isNoCost, float $processingFee = 0.0): array
    {
        $principal = max(0.0, $principal);
        $months = max(1, $months);
        $processingFee = max(0.0, round($processingFee, 2));

        if ($isNoCost || $annualRate <= 0.0) {
            $monthly = round($principal / $months, 2);
            $totalInterest = 0.0;
            $totalPayable = round($principal + $processingFee, 2);
        } else {
            $r = ($annualRate / 12.0) / 100.0;
            $pow = pow(1 + $r, $months);
            $monthly = round($principal * $r * $pow / ($pow - 1), 2);
            $totalPayablePrincipal = round($monthly * $months, 2);
            $totalInterest = max(0.0, round($totalPayablePrincipal - $principal, 2));
            $totalPayable = round($totalPayablePrincipal + $processingFee, 2);
        }

        return [
            'principal' => round($principal, 2),
            'tenure_months' => $months,
            'is_no_cost' => $isNoCost,
            'annual_interest_rate' => round($isNoCost ? 0.0 : $annualRate, 2),
            'monthly_emi' => $monthly,
            'total_interest' => $totalInterest,
            'processing_fee' => $processingFee,
            'total_payable' => $totalPayable,
        ];
    }

    public function getGstConfig(): array
    {
        return array_merge([
            'legal_entity_name' => '',
            'seller_gstin' => '',
            'registered_state' => '',
            'registered_state_code' => '',
            'default_gst_rate' => 18,
            'invoice_prefix' => 'SILO',
            'prices_include_gst' => true,
            'gst_enabled' => true,
        ], $this->commerce->getSettingValue('gst_config'));
    }

    public function getShippingConfig(): array
    {
        return array_merge([
            'free_shipping_threshold' => 1999,
            'flat_shipping_fee' => 150,
            'currency' => 'INR',
            'return_window_days' => 7,
        ], $this->commerce->getSettingValue('shipping_config'));
    }

    public function getEligibleEmiPlans(float $amount): array
    {
        $amount = max(0.0, $amount);
        if ($amount <= 0) {
            return [];
        }
        $out = [];
        foreach ($this->commerce->getEligibleEmiPlanRows($amount) as $row) {
            $calc = self::calculateEmi(
                $amount,
                (float)$row['annual_interest_rate'],
                (int)$row['tenure_months'],
                (bool)$row['is_no_cost'],
                (float)$row['processing_fee']
            );
            $out[] = array_merge([
                'plan_id' => (int)$row['plan_id'],
                'provider_id' => (int)$row['provider_id'],
                'provider_name' => $row['provider_name'],
                'provider_code' => $row['provider_code'],
                'provider_type' => $row['provider_type'],
                'label' => $row['label'] ?: "{$row['provider_name']} {$row['tenure_months']}M",
                'min_order_amount' => (float)$row['min_order_amount'],
                'max_order_amount' => $row['max_order_amount'] !== null ? (float)$row['max_order_amount'] : null,
            ], $calc);
        }
        return $out;
    }

    public function getEmiOverview(float $amount): array
    {
        $amount = max(0.0, $amount);
        return [
            'amount' => $amount,
            'plans' => $this->getEligibleEmiPlans($amount),
            'providers' => $this->commerce->getActiveEmiProviders(),
        ];
    }

    public function validateCoupon(string $code, float $subtotal, int $userId): array
    {
        $clean = strtoupper(trim($code));
        if ($clean === '') {
            return ['valid' => false, 'message' => 'Enter a coupon code.'];
        }
        $coupon = $this->commerce->findCouponByCode($clean);
        if (!$coupon || !(bool)$coupon['is_active']) {
            return ['valid' => false, 'message' => 'This coupon code is invalid or inactive.'];
        }
        $now = time();
        if (!empty($coupon['starts_at']) && strtotime((string)$coupon['starts_at']) > $now) {
            return ['valid' => false, 'message' => 'This promotion has not started yet.'];
        }
        if (!empty($coupon['expires_at']) && strtotime((string)$coupon['expires_at']) < $now) {
            return ['valid' => false, 'message' => 'This coupon has expired.'];
        }
        if ($coupon['usage_limit'] !== null && (int)$coupon['used_count'] >= (int)$coupon['usage_limit']) {
            return ['valid' => false, 'message' => 'This coupon has reached its maximum redemptions.'];
        }
        $minOrder = (float)$coupon['min_order_amount'];
        if ($subtotal < $minOrder) {
            return ['valid' => false, 'message' => 'Minimum order amount of ₹' . number_format($minOrder, 0) . ' required for ' . $clean . '.'];
        }
        if ($this->commerce->countCouponUsageByUser((int)$coupon['coupon_id'], $userId) >= (int)$coupon['per_user_limit']) {
            return ['valid' => false, 'message' => 'You have already used this coupon.'];
        }

        $val = (float)$coupon['discount_value'];
        $discount = $coupon['discount_type'] === 'percent' ? round($subtotal * ($val / 100.0), 2) : $val;
        if ($coupon['max_discount_amount'] !== null && $discount > (float)$coupon['max_discount_amount']) {
            $discount = (float)$coupon['max_discount_amount'];
        }
        $discount = min($subtotal, max(0.0, round($discount, 2)));

        return [
            'valid' => true,
            'message' => "Coupon {$clean} applied — you save ₹" . number_format($discount, 0) . '.',
            'coupon_id' => (int)$coupon['coupon_id'],
            'code' => $coupon['code'],
            'title' => $coupon['title'],
            'discount_type' => $coupon['discount_type'],
            'discount_value' => $val,
            'discount_amount' => $discount,
        ];
    }

    public function validateCartCoupon(int $userId, string $code): array
    {
        $subtotal = $this->carts->getCartSubtotal($userId);
        if ($subtotal <= 0) {
            throw new BadRequestException('Your cart is empty.');
        }
        $result = $this->validateCoupon($code, $subtotal, $userId);
        if (!$result['valid']) {
            throw new BadRequestException($result['message'], ['valid' => false]);
        }
        return $result;
    }

    public function getUserGstRecords(int $userId): array
    {
        $states = [];
        foreach (self::GST_STATES as $code => $name) {
            $states[] = ['code' => $code, 'name' => $name];
        }
        return [
            'profiles' => $this->commerce->getGstProfilesForUser($userId),
            'invoices' => $this->commerce->getInvoicesForUser($userId),
            'states' => $states,
        ];
    }

    public function saveGstProfile(int $userId, array $data): int
    {
        $gstin = strtoupper(trim((string)($data['gstin'] ?? '')));
        $businessName = sanitizeText((string)($data['business_name'] ?? ''));
        $address = sanitizeText((string)($data['registered_address'] ?? ''));
        $stateCode = trim((string)($data['state_code'] ?? ''));
        $isDefault = filter_var($data['is_default'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if (!self::isValidGstin($gstin)) {
            throw new BadRequestException('Enter a valid 15-character GSTIN (e.g. 24ABCDE1234F1Z5).');
        }
        if ($businessName === '' || $address === '') {
            throw new BadRequestException('Business name and registered address are required.');
        }
        if ($stateCode === '') {
            $stateCode = substr($gstin, 0, 2);
        }
        $stateName = self::getStateName($stateCode);

        $this->commerce->beginTransaction();
        if ($isDefault) {
            $this->commerce->clearDefaultGstProfile($userId);
        }
        $id = $this->commerce->upsertGstProfile($userId, $gstin, $businessName, $address, $stateName, $stateCode, $isDefault);
        $this->commerce->commit();
        return $id;
    }

    public function deleteGstProfile(int $userId, int $id): void
    {
        if ($id <= 0) {
            throw new BadRequestException('Invalid GST profile ID.');
        }
        $this->commerce->deleteGstProfile($userId, $id);
    }

    public function placeOrder(int $userId, array $data): array
    {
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
            if (!self::isValidGstin($buyerGstin)) {
                throw new BadRequestException('Enter a valid 15-character business GSTIN.');
            }
            if ($buyerBusinessName === '') {
                throw new BadRequestException('Business name is required for a GST invoice.');
            }
            if ($buyerStateCode === '') {
                $buyerStateCode = substr($buyerGstin, 0, 2);
            }
        } elseif ($buyerStateCode !== '' && !preg_match('/^[0-9]{2}$/', $buyerStateCode)) {
            $buyerStateCode = '';
        }

        if ($shippingAddress === '') {
            throw new BadRequestException('Shipping address is required.');
        }
        if (!in_array($paymentMethod, ['cod', 'card', 'upi'], true)) {
            throw new BadRequestException('Please select a valid payment method.');
        }

        if ($paymentMethod === 'card') {
            $cardNumber = preg_replace('/\s+/', '', (string)($data['card_number'] ?? '')) ?? '';
            $cardExpiry = trim((string)($data['card_expiry'] ?? ''));
            $cardCvv = trim((string)($data['card_cvv'] ?? ''));
            if ($cardNumber === '' || strlen($cardNumber) < 13 || strlen($cardNumber) > 19 || !ctype_digit($cardNumber)) {
                throw new BadRequestException('Invalid card number format.');
            }
            if (!preg_match('/^(0[1-9]|1[0-2])\/[0-9]{2}$/', $cardExpiry)) {
                throw new BadRequestException('Invalid card expiry format. Use MM/YY.');
            }
            if (strlen($cardCvv) < 3 || strlen($cardCvv) > 4 || !ctype_digit($cardCvv)) {
                throw new BadRequestException('Invalid CVV format.');
            }
        }

        if ($paymentMethod === 'upi') {
            $upiId = trim((string)($data['upi_id'] ?? ''));
            if ($upiId === '' || !str_contains($upiId, '@')) {
                throw new BadRequestException('Invalid UPI ID format (e.g. name@bank).');
            }
        }

        $this->orders->beginTransaction();
        $this->inventory->releaseExpiredReservations();
        $this->orders->ensureDefaultPaymentMethods();

        $cartItems = $this->carts->getCartForCheckoutForUpdate($userId);
        if (count($cartItems) === 0) {
            $this->orders->rollBack();
            throw new BadRequestException('Your cart is empty.');
        }

        $myReservations = $this->inventory->getUserReservationsMap($userId);
        $subtotal = 0.0;
        foreach ($cartItems as $item) {
            if (strtolower((string)$item['product_status']) === 'inactive') {
                $this->orders->rollBack();
                throw new BadRequestException("\"{$item['product_name']}\" is no longer available for purchase.");
            }
            $qty = (int)$item['quantity'];
            $vid = (int)$item['variant_id'];
            $otherReserved = max(0, (int)$item['reserved_quantity'] - ($myReservations[$vid] ?? 0));
            $available = max(0, (int)$item['stock_quantity'] - $otherReserved);
            if ($qty > $available) {
                $this->orders->rollBack();
                throw new BadRequestException("Stock check failed: \"{$item['product_name']}\" only has {$available} available right now.");
            }
            $subtotal += (float)$item['price'] * $qty;
        }

        $discountAmount = 0.0;
        $appliedCoupon = null;
        if ($couponCode !== '') {
            $cRes = $this->validateCoupon($couponCode, $subtotal, $userId);
            if (!$cRes['valid']) {
                $this->orders->rollBack();
                throw new BadRequestException($cRes['message']);
            }
            $discountAmount = (float)$cRes['discount_amount'];
            $appliedCoupon = $cRes;
        }

        $shipCfg = $this->getShippingConfig();
        $freeThresh = (float)($shipCfg['free_shipping_threshold'] ?? 1999);
        $flatFee = (float)($shipCfg['flat_shipping_fee'] ?? 150);
        $netAfterDiscount = max(0.0, $subtotal - $discountAmount);
        $shippingCost = $netAfterDiscount >= $freeThresh ? 0.0 : $flatFee;
        $grandTotal = round($netAfterDiscount + $shippingCost, 2);

        $emiSummaryJson = null;
        $validatedEmiPlanId = null;
        if ($paymentMethod === 'card' && $emiPlanId !== null) {
            $matched = null;
            foreach ($this->getEligibleEmiPlans($grandTotal) as $plan) {
                if ($plan['plan_id'] === $emiPlanId) {
                    $matched = $plan;
                    break;
                }
            }
            if (!$matched) {
                $this->orders->rollBack();
                throw new BadRequestException('The selected EMI plan is not eligible for this order total.');
            }
            $validatedEmiPlanId = (int)$matched['plan_id'];
            $emiSummaryJson = json_encode([
                'plan_id' => $validatedEmiPlanId,
                'provider_name' => $matched['provider_name'],
                'provider_type' => $matched['provider_type'],
                'label' => $matched['label'],
                'tenure_months' => $matched['tenure_months'],
                'is_no_cost' => $matched['is_no_cost'],
                'annual_interest_rate' => $matched['annual_interest_rate'],
                'monthly_emi' => $matched['monthly_emi'],
                'total_interest' => $matched['total_interest'],
                'processing_fee' => $matched['processing_fee'],
                'total_payable' => $matched['total_payable'],
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        $paymentMethodId = match ($paymentMethod) {
            'card' => 2,
            'upi' => 3,
            default => 1,
        };
        $paymentStatus = ($paymentMethod === 'cod') ? 'Pending' : 'Completed';
        $orderStatus = ($paymentStatus === 'Completed') ? 'Processing' : 'Pending';

        $orderId = $this->orders->createOrder([
            'user_id' => $userId,
            'total_amount' => $grandTotal,
            'status' => $orderStatus,
            'shipping_address' => $shippingAddress,
            'payment_method' => $paymentMethod,
            'coupon_code' => $appliedCoupon ? $appliedCoupon['code'] : '',
            'discount_amount' => $discountAmount,
            'shipping_cost' => $shippingCost,
            'gst_requested' => $gstRequested,
            'buyer_gstin' => $gstRequested ? $buyerGstin : '',
            'buyer_business_name' => $gstRequested ? $buyerBusinessName : '',
            'buyer_state_code' => $buyerStateCode,
            'emi_plan_id' => $validatedEmiPlanId,
            'emi_summary_json' => $emiSummaryJson,
        ]);

        if ($appliedCoupon) {
            $this->commerce->recordCouponUsage((int)$appliedCoupon['coupon_id'], $userId, $orderId, $discountAmount);
        }

        if ($gstRequested && $saveGstProfile) {
            $gAddr = $buyerRegisteredAddress !== '' ? $buyerRegisteredAddress : $shippingAddress;
            $this->commerce->upsertGstProfile($userId, $buyerGstin, $buyerBusinessName, $gAddr, self::getStateName($buyerStateCode), $buyerStateCode, false);
        }

        foreach ($cartItems as $item) {
            $qty = (int)$item['quantity'];
            $vid = (int)$item['variant_id'];
            $before = (int)$item['stock_quantity'];
            $this->orders->addOrderItem($orderId, $vid, $qty, (float)$item['price']);
            $this->products->decrementVariantStock($vid, $qty);
            $this->inventory->recordMovement($vid, 'sale', -$qty, $before, $before - $qty, 'order', $orderId, "Order #{$orderId} placed ({$paymentMethod})", $userId);
        }

        $this->inventory->releaseUserReservations($userId, 'converted');
        $this->orders->addPayment($orderId, $paymentMethodId, $grandTotal, $paymentStatus);
        $invoice = $this->generateInvoiceForOrder($orderId);
        $this->orders->addStatusHistory($orderId, $orderStatus, 'Order placed via checkout.', $userId);
        $this->carts->clearForUser($userId);
        $this->orders->commit();

        $this->notifications->create(
            $userId,
            'order',
            "Order #{$orderId} confirmed",
            'Your order totalling ₹' . number_format($grandTotal, 0) . " is confirmed. Invoice {$invoice['invoice_number']} is ready.",
            "/orders/{$orderId}/invoice"
        );

        return [
            'order_id' => $orderId,
            'invoice_number' => $invoice['invoice_number'] ?? null,
            'cart_count' => 0,
        ];
    }

    public function generateInvoiceForOrder(int $orderId): array
    {
        $existing = $this->commerce->getInvoiceByOrderId($orderId);
        if ($existing) {
            return $existing;
        }
        $order = $this->orders->findForInvoice($orderId);
        if (!$order) {
            throw new NotFoundException('Order not found for invoice generation.');
        }

        $gstConfig = $this->getGstConfig();
        $defaultRate = (float)($gstConfig['default_gst_rate'] ?? 18.0);
        $pricesIncludeGst = (bool)($gstConfig['prices_include_gst'] ?? true);
        $sellerCode = trim((string)($gstConfig['registered_state_code'] ?? ''));
        $buyerCode = trim((string)($order['buyer_state_code'] ?? ''));
        $taxType = ($sellerCode !== '' && $buyerCode !== '' && $sellerCode === $buyerCode) ? 'intra_state' : 'inter_state';

        $items = $this->orders->getItemsWithTaxMeta($orderId, $defaultRate);
        $subtotal = 0.0;
        foreach ($items as $it) {
            $subtotal += (float)$it['price_per_item'] * (int)$it['quantity'];
        }
        $discountTotal = max(0.0, (float)($order['discount_amount'] ?? 0));
        $shippingTotal = max(0.0, (float)($order['shipping_cost'] ?? max(0.0, (float)$order['total_amount'] - $subtotal + $discountTotal)));

        $lineRows = [];
        $sumTaxable = $sumCgst = $sumSgst = $sumIgst = 0.0;

        foreach ($items as $it) {
            $qty = (int)$it['quantity'];
            $unitPrice = (float)$it['price_per_item'];
            $grossLine = $unitPrice * $qty;
            $lineShare = $subtotal > 0 ? ($grossLine / $subtotal) : 0.0;
            $netLine = max(0.0, round($grossLine - ($discountTotal * $lineShare), 2));
            $rate = (float)$it['gst_rate'];

            if ($pricesIncludeGst) {
                $taxable = $rate > 0 ? round($netLine / (1 + $rate / 100.0), 2) : $netLine;
                $tax = round($netLine - $taxable, 2);
                $lineTotal = $netLine;
            } else {
                $taxable = $netLine;
                $tax = round($taxable * ($rate / 100.0), 2);
                $lineTotal = round($taxable + $tax, 2);
            }

            if ($taxType === 'intra_state') {
                $cgst = round($tax / 2.0, 2);
                $sgst = round($tax - $cgst, 2);
                $igst = 0.0;
            } else {
                $cgst = 0.0;
                $sgst = 0.0;
                $igst = $tax;
            }

            $sumTaxable += $taxable;
            $sumCgst += $cgst;
            $sumSgst += $sgst;
            $sumIgst += $igst;

            $parts = [];
            if (!empty($it['color'])) $parts[] = $it['color'];
            if (!empty($it['ram_gb'])) $parts[] = $it['ram_gb'] . 'GB';
            if (!empty($it['storage_gb'])) $parts[] = $it['storage_gb'] . 'GB';

            $lineRows[] = [
                'order_item_id' => (int)$it['order_item_id'],
                'product_name' => $it['product_name'],
                'variant_label' => implode(' / ', $parts) ?: 'Standard',
                'hsn_code' => (string)$it['hsn_code'],
                'quantity' => $qty,
                'unit_price' => $unitPrice,
                'taxable_value' => $taxable,
                'gst_rate' => $rate,
                'cgst_amount' => $cgst,
                'sgst_amount' => $sgst,
                'igst_amount' => $igst,
                'line_total' => $lineTotal,
            ];
        }

        $fy = self::currentFinancialYear(strtotime((string)$order['order_date']) ?: time());
        $prefix = preg_replace('/[^A-Z0-9\/-]/', '', strtoupper((string)($gstConfig['invoice_prefix'] ?? 'SILO'))) ?: 'SILO';
        $nextSeq = $this->commerce->countInvoicesInFinancialYear($fy) + 1;
        $invoiceNumber = sprintf('%s/%s/%04d', $prefix, $fy, $nextSeq);
        if ($this->commerce->invoiceNumberExists($invoiceNumber)) {
            $invoiceNumber = sprintf('%s/%s/%04d-%d', $prefix, $fy, $nextSeq, $orderId);
        }

        $buyerStateName = $buyerCode !== '' ? self::getStateName($buyerCode) : '';
        $invoiceId = $this->commerce->insertInvoice([
            'oid' => $orderId,
            'inum' => $invoiceNumber,
            'fy' => $fy,
            'idate' => $order['order_date'],
            'slegal' => (string)($gstConfig['legal_entity_name'] ?? ''),
            'sgstin' => (string)($gstConfig['seller_gstin'] ?? ''),
            'sstate' => (string)($gstConfig['registered_state'] ?? ''),
            'scode' => $sellerCode,
            'bname' => $order['full_name'],
            'bgstin' => (string)($order['buyer_gstin'] ?? ''),
            'bbiz' => (string)($order['buyer_business_name'] ?? ''),
            'baddr' => $order['shipping_address'],
            'bcode' => $buyerCode,
            'pos' => $buyerStateName !== '' ? "{$buyerStateName} ({$buyerCode})" : 'Not specified',
            'ttype' => $taxType,
            'taxable' => round($sumTaxable, 2),
            'cgst' => round($sumCgst, 2),
            'sgst' => round($sumSgst, 2),
            'igst' => round($sumIgst, 2),
            'disc' => round($discountTotal, 2),
            'ship' => round($shippingTotal, 2),
            'total' => round((float)$order['total_amount'], 2),
        ]);

        foreach ($lineRows as $lr) {
            $this->commerce->insertInvoiceItem($invoiceId, $lr);
        }

        return $this->commerce->getInvoiceByOrderId($orderId) ?: [];
    }
}
