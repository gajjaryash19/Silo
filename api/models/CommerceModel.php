<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/core/bootstrap.php';

class CommerceModel
{
    private PDO $db;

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

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? getDatabaseConnection();
    }

    public static function isValidGstin(string $gstin): bool
    {
        $clean = strtoupper(trim($gstin));
        return (bool)preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/', $clean);
    }

    public static function currentFinancialYear(?int $timestamp = null): string
    {
        $ts = $timestamp ?? time();
        $year = (int)gmdate('Y', $ts);
        $month = (int)gmdate('n', $ts);
        $start = $month >= 4 ? $year : $year - 1;
        return sprintf('%d-%02d', $start, ($start + 1) % 100);
    }

    public static function getStateName(string $code): string
    {
        $padded = str_pad(trim($code), 2, '0', STR_PAD_LEFT);
        return self::GST_STATES[$padded] ?? '';
    }

    public function getGstConfig(): array
    {
        $stmt = $this->db->prepare("SELECT setting_value FROM website_settings WHERE setting_key = 'gst_config'");
        $stmt->execute();
        $raw = $stmt->fetchColumn();
        $decoded = $raw ? (is_array($raw) ? $raw : json_decode((string)$raw, true)) : [];
        return array_merge([
            'legal_entity_name' => '',
            'seller_gstin' => '',
            'registered_state' => '',
            'registered_state_code' => '',
            'default_gst_rate' => 18,
            'invoice_prefix' => 'SILO',
            'prices_include_gst' => true,
            'gst_enabled' => true,
        ], is_array($decoded) ? $decoded : []);
    }

    public function getShippingConfig(): array
    {
        $stmt = $this->db->prepare("SELECT setting_value FROM website_settings WHERE setting_key = 'shipping_config'");
        $stmt->execute();
        $raw = $stmt->fetchColumn();
        $decoded = $raw ? (is_array($raw) ? $raw : json_decode((string)$raw, true)) : [];
        return array_merge([
            'free_shipping_threshold' => 1999,
            'flat_shipping_fee' => 150,
            'currency' => 'INR',
            'return_window_days' => 7,
        ], is_array($decoded) ? $decoded : []);
    }

    public static function calculateEmi(
        float $principal,
        float $annualRate,
        int $months,
        bool $isNoCost,
        float $processingFee = 0.0
    ): array {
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

    public function getEligibleEmiPlans(float $amount): array
    {
        if ($amount <= 0) {
            return [];
        }
        $stmt = $this->db->prepare('
            SELECT ep.*, p.provider_name, p.provider_code, p.provider_type
            FROM emi_plans ep
            INNER JOIN emi_providers p ON p.provider_id = ep.provider_id
            WHERE ep.is_active = TRUE AND p.is_active = TRUE
              AND ep.min_order_amount <= :amt
              AND (ep.max_order_amount IS NULL OR ep.max_order_amount >= :amt2)
            ORDER BY ep.is_no_cost DESC, ep.tenure_months ASC, p.provider_name ASC
        ');
        $stmt->execute(['amt' => $amount, 'amt2' => $amount]);
        $out = [];
        foreach ($stmt->fetchAll() as $row) {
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

    public function findEmiPlanById(int $planId, float $amount): array|false
    {
        foreach ($this->getEligibleEmiPlans($amount) as $plan) {
            if ($plan['plan_id'] === $planId) {
                return $plan;
            }
        }
        return false;
    }

    public function validateCoupon(string $code, float $subtotal, int $userId): array
    {
        $clean = strtoupper(trim($code));
        if ($clean === '') {
            return ['valid' => false, 'message' => 'Enter a coupon code.'];
        }
        $stmt = $this->db->prepare('SELECT * FROM coupons WHERE UPPER(code) = :code');
        $stmt->execute(['code' => $clean]);
        $coupon = $stmt->fetch();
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
            return [
                'valid' => false,
                'message' => 'Minimum order amount of ₹' . number_format($minOrder, 0) . ' required for ' . $clean . '.',
            ];
        }
        $uStmt = $this->db->prepare('SELECT COUNT(*) FROM coupon_usage WHERE coupon_id = :cid AND user_id = :uid');
        $uStmt->execute(['cid' => (int)$coupon['coupon_id'], 'uid' => $userId]);
        if ((int)$uStmt->fetchColumn() >= (int)$coupon['per_user_limit']) {
            return ['valid' => false, 'message' => 'You have already used this coupon.'];
        }

        $val = (float)$coupon['discount_value'];
        $discount = $coupon['discount_type'] === 'percent'
            ? round($subtotal * ($val / 100.0), 2)
            : $val;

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

    public function generateInvoiceForOrder(int $orderId): array
    {
        // Idempotent: return existing invoice if already issued
        $existing = $this->getInvoiceByOrderId($orderId);
        if ($existing) {
            return $existing;
        }

        $oStmt = $this->db->prepare('
            SELECT o.*, u.full_name, u.email
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id
            WHERE o.order_id = :oid
        ');
        $oStmt->execute(['oid' => $orderId]);
        $order = $oStmt->fetch();
        if (!$order) {
            throw new RuntimeException('Order not found for invoice generation.');
        }

        $gstConfig = $this->getGstConfig();
        $defaultRate = (float)($gstConfig['default_gst_rate'] ?? 18.0);
        $pricesIncludeGst = (bool)($gstConfig['prices_include_gst'] ?? true);
        $sellerCode = trim((string)($gstConfig['registered_state_code'] ?? ''));
        $buyerCode = trim((string)($order['buyer_state_code'] ?? ''));
        $taxType = ($sellerCode !== '' && $buyerCode !== '' && $sellerCode === $buyerCode)
            ? 'intra_state'
            : 'inter_state';

        $itemsStmt = $this->db->prepare('
            SELECT oi.*, pv.color, pv.ram_gb, pv.storage_gb,
                   p.product_name,
                   COALESCE(p.hsn_code, c.hsn_code, \'8517\') AS hsn_code,
                   COALESCE(p.gst_rate, c.gst_rate, :default_rate) AS gst_rate
            FROM order_items oi
            INNER JOIN product_variants pv ON pv.variant_id = oi.variant_id
            INNER JOIN products p ON p.product_id = pv.product_id
            LEFT JOIN categories c ON c.category_id = p.category_id
            WHERE oi.order_id = :oid
            ORDER BY oi.order_item_id ASC
        ');
        $itemsStmt->execute(['oid' => $orderId, 'default_rate' => $defaultRate]);
        $items = $itemsStmt->fetchAll();

        $subtotal = 0.0;
        foreach ($items as $it) {
            $subtotal += (float)$it['price_per_item'] * (int)$it['quantity'];
        }
        $discountTotal = max(0.0, (float)($order['discount_amount'] ?? 0));
        $shippingTotal = max(0.0, (float)($order['shipping_cost'] ?? max(0.0, (float)$order['total_amount'] - $subtotal + $discountTotal)));

        $lineRows = [];
        $sumTaxable = 0.0;
        $sumCgst = 0.0;
        $sumSgst = 0.0;
        $sumIgst = 0.0;

        foreach ($items as $it) {
            $qty = (int)$it['quantity'];
            $unitPrice = (float)$it['price_per_item'];
            $grossLine = $unitPrice * $qty;
            // Allocate coupon discount proportionally across line items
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
        $seqStmt = $this->db->prepare('SELECT COUNT(*) FROM invoices WHERE financial_year = :fy');
        $seqStmt->execute(['fy' => $fy]);
        $nextSeq = (int)$seqStmt->fetchColumn() + 1;
        $invoiceNumber = sprintf('%s/%s/%04d', $prefix, $fy, $nextSeq);

        // Guard against duplicate number race by appending orderId if needed
        $chkStmt = $this->db->prepare('SELECT 1 FROM invoices WHERE invoice_number = :num');
        $chkStmt->execute(['num' => $invoiceNumber]);
        if ($chkStmt->fetchColumn()) {
            $invoiceNumber = sprintf('%s/%s/%04d-%d', $prefix, $fy, $nextSeq, $orderId);
        }

        $buyerStateName = $buyerCode !== '' ? self::getStateName($buyerCode) : '';
        $placeOfSupply = $buyerStateName !== '' ? "{$buyerStateName} ({$buyerCode})" : 'Not specified';

        $insInv = $this->db->prepare('
            INSERT INTO invoices (
                order_id, invoice_number, financial_year, invoice_date,
                seller_legal_name, seller_gstin, seller_state, seller_state_code,
                buyer_name, buyer_gstin, buyer_business_name, buyer_address, buyer_state_code,
                place_of_supply, tax_type, taxable_amount, cgst_amount, sgst_amount, igst_amount,
                discount_amount, shipping_amount, total_amount
            ) VALUES (
                :oid, :inum, :fy, :idate,
                NULLIF(:slegal, \'\'), NULLIF(:sgstin, \'\'), NULLIF(:sstate, \'\'), NULLIF(:scode, \'\'),
                :bname, NULLIF(:bgstin, \'\'), NULLIF(:bbiz, \'\'), :baddr, NULLIF(:bcode, \'\'),
                :pos, :ttype, :taxable, :cgst, :sgst, :igst,
                :disc, :ship, :total
            )
            RETURNING invoice_id
        ');
        $insInv->execute([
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
            'pos' => $placeOfSupply,
            'ttype' => $taxType,
            'taxable' => round($sumTaxable, 2),
            'cgst' => round($sumCgst, 2),
            'sgst' => round($sumSgst, 2),
            'igst' => round($sumIgst, 2),
            'disc' => round($discountTotal, 2),
            'ship' => round($shippingTotal, 2),
            'total' => round((float)$order['total_amount'], 2),
        ]);
        $invoiceId = (int)$insInv->fetchColumn();

        $insItem = $this->db->prepare('
            INSERT INTO invoice_items (
                invoice_id, order_item_id, product_name, variant_label, hsn_code,
                quantity, unit_price, taxable_value, gst_rate, cgst_amount, sgst_amount, igst_amount, line_total
            ) VALUES (
                :iid, :oiid, :pname, :vlabel, :hsn,
                :qty, :uprice, :tval, :rate, :cgst, :sgst, :igst, :ltotal
            )
        ');
        foreach ($lineRows as $lr) {
            $insItem->execute([
                'iid' => $invoiceId,
                'oiid' => $lr['order_item_id'],
                'pname' => $lr['product_name'],
                'vlabel' => $lr['variant_label'],
                'hsn' => $lr['hsn_code'],
                'qty' => $lr['quantity'],
                'uprice' => $lr['unit_price'],
                'tval' => $lr['taxable_value'],
                'rate' => $lr['gst_rate'],
                'cgst' => $lr['cgst_amount'],
                'sgst' => $lr['sgst_amount'],
                'igst' => $lr['igst_amount'],
                'ltotal' => $lr['line_total'],
            ]);
        }

        return $this->getInvoiceByOrderId($orderId) ?: [];
    }

    public function getInvoiceByOrderId(int $orderId): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM invoices WHERE order_id = :oid');
        $stmt->execute(['oid' => $orderId]);
        $inv = $stmt->fetch();
        if (!$inv) {
            return false;
        }
        $iStmt = $this->db->prepare('SELECT * FROM invoice_items WHERE invoice_id = :iid ORDER BY invoice_item_id ASC');
        $iStmt->execute(['iid' => (int)$inv['invoice_id']]);
        $items = array_map(fn($it) => [
            'invoice_item_id' => (int)$it['invoice_item_id'],
            'product_name' => $it['product_name'],
            'variant_label' => $it['variant_label'] ?? '',
            'hsn_code' => $it['hsn_code'],
            'quantity' => (int)$it['quantity'],
            'unit_price' => (float)$it['unit_price'],
            'taxable_value' => (float)$it['taxable_value'],
            'gst_rate' => (float)$it['gst_rate'],
            'cgst_amount' => (float)$it['cgst_amount'],
            'sgst_amount' => (float)$it['sgst_amount'],
            'igst_amount' => (float)$it['igst_amount'],
            'line_total' => (float)$it['line_total'],
        ], $iStmt->fetchAll());

        return [
            'invoice_id' => (int)$inv['invoice_id'],
            'order_id' => (int)$inv['order_id'],
            'invoice_number' => $inv['invoice_number'],
            'financial_year' => $inv['financial_year'],
            'invoice_date' => $inv['invoice_date'],
            'seller_legal_name' => $inv['seller_legal_name'] ?? '',
            'seller_gstin' => $inv['seller_gstin'] ?? '',
            'seller_state' => $inv['seller_state'] ?? '',
            'seller_state_code' => $inv['seller_state_code'] ?? '',
            'buyer_name' => $inv['buyer_name'],
            'buyer_gstin' => $inv['buyer_gstin'] ?? '',
            'buyer_business_name' => $inv['buyer_business_name'] ?? '',
            'buyer_address' => $inv['buyer_address'],
            'buyer_state_code' => $inv['buyer_state_code'] ?? '',
            'place_of_supply' => $inv['place_of_supply'] ?? '',
            'tax_type' => $inv['tax_type'],
            'taxable_amount' => (float)$inv['taxable_amount'],
            'cgst_amount' => (float)$inv['cgst_amount'],
            'sgst_amount' => (float)$inv['sgst_amount'],
            'igst_amount' => (float)$inv['igst_amount'],
            'discount_amount' => (float)$inv['discount_amount'],
            'shipping_amount' => (float)$inv['shipping_amount'],
            'total_amount' => (float)$inv['total_amount'],
            'items' => $items,
        ];
    }
}
