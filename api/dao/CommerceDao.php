<?php
declare(strict_types=1);

class CommerceDao extends BaseDao
{
    // Website settings
    public function getSettingValue(string $key): array
    {
        $stmt = $this->db->prepare('SELECT setting_value FROM website_settings WHERE setting_key = :key');
        $stmt->execute(['key' => $key]);
        $raw = $stmt->fetchColumn();
        $decoded = $raw ? (is_array($raw) ? $raw : json_decode((string)$raw, true)) : [];
        return is_array($decoded) ? $decoded : [];
    }

    public function getAllSettings(): array
    {
        $rows = $this->db->query('SELECT setting_key, setting_value, setting_group, description, updated_at FROM website_settings ORDER BY setting_key ASC')->fetchAll();
        $out = [];
        foreach ($rows as $row) {
            $val = $row['setting_value'];
            $decoded = is_array($val) ? $val : (json_decode((string)$val, true) ?: []);
            $out[$row['setting_key']] = [
                'setting_key' => $row['setting_key'],
                'setting_value' => $decoded,
                'setting_group' => $row['setting_group'],
                'description' => $row['description'] ?? '',
                'updated_at' => $row['updated_at'],
            ];
        }
        return $out;
    }

    public function upsertSetting(string $key, array $cleanValue, string $group, int $actorId): void
    {
        $this->db->prepare('
            INSERT INTO website_settings (setting_key, setting_value, setting_group, updated_by, updated_at)
            VALUES (:key, :val::jsonb, :group, :uid, CURRENT_TIMESTAMP)
            ON CONFLICT (setting_key) DO UPDATE SET
                setting_value = EXCLUDED.setting_value,
                updated_by = EXCLUDED.updated_by,
                updated_at = CURRENT_TIMESTAMP
        ')->execute([
            'key' => $key,
            'val' => json_encode($cleanValue, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'group' => $group,
            'uid' => $actorId,
        ]);
    }

    // EMI providers & plans
    public function getActiveEmiProviders(): array
    {
        return array_map(fn($p) => [
            'provider_id' => (int)$p['provider_id'],
            'provider_name' => $p['provider_name'],
            'provider_code' => $p['provider_code'],
            'provider_type' => $p['provider_type'],
        ], $this->db->query('
            SELECT provider_id, provider_name, provider_code, provider_type
            FROM emi_providers
            WHERE is_active = TRUE
            ORDER BY provider_name ASC
        ')->fetchAll());
    }

    public function getAllEmiProviders(): array
    {
        return array_map(fn($p) => [
            'provider_id' => (int)$p['provider_id'],
            'provider_name' => $p['provider_name'],
            'provider_code' => $p['provider_code'],
            'provider_type' => $p['provider_type'],
            'is_active' => (bool)$p['is_active'],
        ], $this->db->query('SELECT * FROM emi_providers ORDER BY provider_name ASC')->fetchAll());
    }

    public function getAllEmiPlans(): array
    {
        return array_map(fn($r) => [
            'plan_id' => (int)$r['plan_id'],
            'provider_id' => (int)$r['provider_id'],
            'provider_name' => $r['provider_name'],
            'provider_code' => $r['provider_code'],
            'provider_type' => $r['provider_type'],
            'label' => $r['label'] ?? '',
            'tenure_months' => (int)$r['tenure_months'],
            'is_no_cost' => (bool)$r['is_no_cost'],
            'annual_interest_rate' => (float)$r['annual_interest_rate'],
            'processing_fee' => (float)$r['processing_fee'],
            'min_order_amount' => (float)$r['min_order_amount'],
            'max_order_amount' => $r['max_order_amount'] !== null ? (float)$r['max_order_amount'] : null,
            'is_active' => (bool)$r['is_active'],
        ], $this->db->query('
            SELECT ep.*, p.provider_name, p.provider_code, p.provider_type
            FROM emi_plans ep
            INNER JOIN emi_providers p ON p.provider_id = ep.provider_id
            ORDER BY p.provider_name ASC, ep.tenure_months ASC
        ')->fetchAll());
    }

    public function getEligibleEmiPlanRows(float $amount): array
    {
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
        return $stmt->fetchAll();
    }

    public function upsertEmiProvider(int $id, string $name, string $code, string $type, bool $active): int
    {
        if ($id > 0) {
            $stmt = $this->db->prepare('UPDATE emi_providers SET provider_name=:n, provider_code=:c, provider_type=:t, is_active=:a WHERE provider_id=:id');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $this->db->prepare('INSERT INTO emi_providers (provider_name, provider_code, provider_type, is_active) VALUES (:n, :c, :t, :a) RETURNING provider_id');
        }
        $stmt->bindValue('n', $name);
        $stmt->bindValue('c', $code);
        $stmt->bindValue('t', $type);
        $stmt->bindValue('a', $active, PDO::PARAM_BOOL);
        $stmt->execute();
        return $id > 0 ? $id : (int)$stmt->fetchColumn();
    }

    public function upsertEmiPlan(int $id, array $data): int
    {
        if ($id > 0) {
            $stmt = $this->db->prepare('
                UPDATE emi_plans
                SET provider_id=:pid, label=:lbl, tenure_months=:ten, is_no_cost=:nc,
                    annual_interest_rate=:rate, processing_fee=:fee, min_order_amount=:min_a,
                    max_order_amount=:max_a, is_active=:act
                WHERE plan_id=:id
            ');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $this->db->prepare('
                INSERT INTO emi_plans (provider_id, label, tenure_months, is_no_cost, annual_interest_rate, processing_fee, min_order_amount, max_order_amount, is_active)
                VALUES (:pid, :lbl, :ten, :nc, :rate, :fee, :min_a, :max_a, :act)
                RETURNING plan_id
            ');
        }
        $stmt->bindValue('pid', $data['provider_id'], PDO::PARAM_INT);
        $stmt->bindValue('lbl', $data['label']);
        $stmt->bindValue('ten', $data['tenure_months'], PDO::PARAM_INT);
        $stmt->bindValue('nc', $data['is_no_cost'], PDO::PARAM_BOOL);
        $stmt->bindValue('rate', $data['annual_interest_rate']);
        $stmt->bindValue('fee', $data['processing_fee']);
        $stmt->bindValue('min_a', $data['min_order_amount']);
        $stmt->bindValue('max_a', $data['max_order_amount'], $data['max_order_amount'] === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('act', $data['is_active'], PDO::PARAM_BOOL);
        $stmt->execute();
        return $id > 0 ? $id : (int)$stmt->fetchColumn();
    }

    public function deleteEmiPlan(int $planId): void
    {
        $this->db->prepare('DELETE FROM emi_plans WHERE plan_id = :id')->execute(['id' => $planId]);
    }

    // Coupons
    public function getAllCoupons(): array
    {
        return array_map(fn($c) => [
            'coupon_id' => (int)$c['coupon_id'],
            'code' => $c['code'],
            'title' => $c['title'],
            'description' => $c['description'] ?? '',
            'discount_type' => $c['discount_type'],
            'discount_value' => (float)$c['discount_value'],
            'min_order_amount' => (float)$c['min_order_amount'],
            'max_discount_amount' => $c['max_discount_amount'] !== null ? (float)$c['max_discount_amount'] : null,
            'usage_limit' => $c['usage_limit'] !== null ? (int)$c['usage_limit'] : null,
            'per_user_limit' => (int)$c['per_user_limit'],
            'used_count' => (int)$c['used_count'],
            'starts_at' => $c['starts_at'],
            'expires_at' => $c['expires_at'],
            'is_active' => (bool)$c['is_active'],
            'created_at' => $c['created_at'],
        ], $this->db->query('SELECT * FROM coupons ORDER BY created_at DESC, coupon_id DESC')->fetchAll());
    }

    public function findCouponByCode(string $code): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM coupons WHERE UPPER(code) = :code');
        $stmt->execute(['code' => strtoupper(trim($code))]);
        return $stmt->fetch();
    }

    public function countCouponUsageByUser(int $couponId, int $userId): int
    {
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM coupon_usage WHERE coupon_id = :cid AND user_id = :uid');
        $stmt->execute(['cid' => $couponId, 'uid' => $userId]);
        return (int)$stmt->fetchColumn();
    }

    public function recordCouponUsage(int $couponId, int $userId, int $orderId, float $discountApplied): void
    {
        $this->db->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE coupon_id = :cid')
            ->execute(['cid' => $couponId]);
        $this->db->prepare('INSERT INTO coupon_usage (coupon_id, user_id, order_id, discount_applied) VALUES (:cid, :uid, :oid, :disc)')
            ->execute(['cid' => $couponId, 'uid' => $userId, 'oid' => $orderId, 'disc' => $discountApplied]);
    }

    public function upsertCoupon(int $id, array $data): int
    {
        if ($id > 0) {
            $stmt = $this->db->prepare('
                UPDATE coupons
                SET code=:code, title=:title, description=:desc, discount_type=:type, discount_value=:val,
                    min_order_amount=:min_o, max_discount_amount=:max_d, usage_limit=:ulim,
                    per_user_limit=:plim, expires_at=:exp, is_active=:act
                WHERE coupon_id=:id
            ');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $this->db->prepare('
                INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, per_user_limit, expires_at, is_active)
                VALUES (:code, :title, :desc, :type, :val, :min_o, :max_d, :ulim, :plim, :exp, :act)
                RETURNING coupon_id
            ');
        }
        $stmt->bindValue('code', $data['code']);
        $stmt->bindValue('title', $data['title']);
        $stmt->bindValue('desc', $data['description']);
        $stmt->bindValue('type', $data['discount_type']);
        $stmt->bindValue('val', $data['discount_value']);
        $stmt->bindValue('min_o', $data['min_order_amount']);
        $stmt->bindValue('max_d', $data['max_discount_amount'], $data['max_discount_amount'] === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('ulim', $data['usage_limit'], $data['usage_limit'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue('plim', $data['per_user_limit'], PDO::PARAM_INT);
        $stmt->bindValue('exp', $data['expires_at'], $data['expires_at'] === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('act', $data['is_active'], PDO::PARAM_BOOL);
        $stmt->execute();
        return $id > 0 ? $id : (int)$stmt->fetchColumn();
    }

    public function deleteCoupon(int $couponId): void
    {
        $this->db->prepare('DELETE FROM coupons WHERE coupon_id = :id')->execute(['id' => $couponId]);
    }

    // GST Profiles
    public function getGstProfilesForUser(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM gst_details WHERE user_id = :uid ORDER BY is_default DESC, created_at DESC');
        $stmt->execute(['uid' => $userId]);
        return array_map(fn($r) => [
            'gst_detail_id' => (int)$r['gst_detail_id'],
            'gstin' => $r['gstin'],
            'business_name' => $r['business_name'],
            'registered_address' => $r['registered_address'],
            'state_name' => $r['state_name'] ?? '',
            'state_code' => $r['state_code'] ?? '',
            'is_default' => (bool)$r['is_default'],
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }

    public function clearDefaultGstProfile(int $userId): void
    {
        $this->db->prepare('UPDATE gst_details SET is_default = FALSE WHERE user_id = :uid')->execute(['uid' => $userId]);
    }

    public function upsertGstProfile(int $userId, string $gstin, string $bizName, string $address, string $stateName, string $stateCode, bool $isDefault): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO gst_details (user_id, gstin, business_name, registered_address, state_name, state_code, is_default)
            VALUES (:uid, :gstin, :biz, :addr, :sname, :scode, :def)
            ON CONFLICT (user_id, gstin) DO UPDATE SET
                business_name = EXCLUDED.business_name,
                registered_address = EXCLUDED.registered_address,
                state_name = EXCLUDED.state_name,
                state_code = EXCLUDED.state_code,
                is_default = EXCLUDED.is_default
            RETURNING gst_detail_id
        ');
        $stmt->bindValue('uid', $userId, PDO::PARAM_INT);
        $stmt->bindValue('gstin', $gstin);
        $stmt->bindValue('biz', $bizName);
        $stmt->bindValue('addr', $address);
        $stmt->bindValue('sname', $stateName);
        $stmt->bindValue('scode', $stateCode);
        $stmt->bindValue('def', $isDefault, PDO::PARAM_BOOL);
        $stmt->execute();
        return (int)$stmt->fetchColumn();
    }

    public function deleteGstProfile(int $userId, int $id): void
    {
        $this->db->prepare('DELETE FROM gst_details WHERE gst_detail_id = :id AND user_id = :uid')
            ->execute(['id' => $id, 'uid' => $userId]);
    }

    // Invoices
    public function getInvoicesForUser(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT i.invoice_id, i.order_id, i.invoice_number, i.financial_year, i.invoice_date,
                   i.tax_type, i.taxable_amount, i.cgst_amount, i.sgst_amount, i.igst_amount,
                   i.total_amount, i.buyer_gstin, i.buyer_business_name
            FROM invoices i
            INNER JOIN orders o ON o.order_id = i.order_id
            WHERE o.user_id = :uid
            ORDER BY i.invoice_date DESC
        ');
        $stmt->execute(['uid' => $userId]);
        return array_map(fn($i) => [
            'invoice_id' => (int)$i['invoice_id'],
            'order_id' => (int)$i['order_id'],
            'invoice_number' => $i['invoice_number'],
            'financial_year' => $i['financial_year'],
            'invoice_date' => $i['invoice_date'],
            'tax_type' => $i['tax_type'],
            'taxable_amount' => (float)$i['taxable_amount'],
            'cgst_amount' => (float)$i['cgst_amount'],
            'sgst_amount' => (float)$i['sgst_amount'],
            'igst_amount' => (float)$i['igst_amount'],
            'total_amount' => (float)$i['total_amount'],
            'buyer_gstin' => $i['buyer_gstin'] ?? '',
            'buyer_business_name' => $i['buyer_business_name'] ?? '',
        ], $stmt->fetchAll());
    }

    public function getAllInvoiceRowsForAdmin(): array
    {
        return $this->db->query('
            SELECT i.*, o.status AS order_status
            FROM invoices i
            INNER JOIN orders o ON o.order_id = i.order_id
            ORDER BY i.invoice_date DESC, i.invoice_id DESC
        ')->fetchAll();
    }

    public function countInvoicesInFinancialYear(string $fy): int
    {
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM invoices WHERE financial_year = :fy');
        $stmt->execute(['fy' => $fy]);
        return (int)$stmt->fetchColumn();
    }

    public function countAllInvoices(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM invoices')->fetchColumn();
    }

    public function invoiceNumberExists(string $number): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM invoices WHERE invoice_number = :num');
        $stmt->execute(['num' => $number]);
        return (bool)$stmt->fetchColumn();
    }

    public function insertInvoice(array $inv): int
    {
        $stmt = $this->db->prepare('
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
        $stmt->execute($inv);
        return (int)$stmt->fetchColumn();
    }

    public function insertInvoiceItem(int $invoiceId, array $lr): void
    {
        $this->db->prepare('
            INSERT INTO invoice_items (
                invoice_id, order_item_id, product_name, variant_label, hsn_code,
                quantity, unit_price, taxable_value, gst_rate, cgst_amount, sgst_amount, igst_amount, line_total
            ) VALUES (
                :iid, :oiid, :pname, :vlabel, :hsn,
                :qty, :uprice, :tval, :rate, :cgst, :sgst, :igst, :ltotal
            )
        ')->execute([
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

    public function getInvoiceReportRows(): array
    {
        return $this->db->query('
            SELECT invoice_number, financial_year, order_id, invoice_date, buyer_name, buyer_gstin,
                   place_of_supply, tax_type, taxable_amount, cgst_amount, sgst_amount, igst_amount, total_amount
            FROM invoices
            ORDER BY invoice_date DESC
        ')->fetchAll(PDO::FETCH_NUM);
    }
}
