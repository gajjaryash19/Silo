<?php
declare(strict_types=1);

class DeviceWarrantyDao extends BaseDao
{
    public function findByIdentifier(string $identifier): array|false
    {
        $stmt = $this->db->prepare('
            SELECT d.*,
                   w.warranty_id, w.warranty_provider, w.warranty_type,
                   w.warranty_start_date, w.warranty_expiry_date,
                   w.coverage_summary, w.support_url, w.status AS warranty_raw_status,
                   p.product_name AS catalog_product_name
            FROM device_information d
            LEFT JOIN warranty_records w ON w.device_id = d.device_id
            LEFT JOIN products p ON p.product_id = d.product_id
            WHERE d.identifier_value = :val OR d.imei_secondary = :val2
            LIMIT 1
        ');
        $stmt->execute(['val' => $identifier, 'val2' => $identifier]);
        return $stmt->fetch();
    }

    public function logCheck(?int $userId, string $type, string $identifier, ?bool $luhnValid, ?string $tacCode, string $source, ?int $matchedDeviceId): void
    {
        $this->db->prepare('
            INSERT INTO device_checks (
                user_id, identifier_type, identifier_value, luhn_valid, tac_code,
                lookup_source, matched_device_id, ip_address
            ) VALUES (
                :uid, :type, :val, :luhn, :tac, :src, :did, :ip
            )
        ')->execute([
            'uid' => $userId,
            'type' => $type,
            'val' => $identifier,
            'luhn' => $luhnValid === null ? null : ($luhnValid ? 'true' : 'false'),
            'tac' => $tacCode,
            'src' => $source,
            'did' => $matchedDeviceId,
            'ip' => $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    }

    public function getUserDevicesRaw(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT d.*, w.warranty_provider, w.warranty_type, w.warranty_start_date,
                   w.warranty_expiry_date, w.coverage_summary, w.support_url, w.status AS warranty_raw_status
            FROM device_information d
            LEFT JOIN warranty_records w ON w.device_id = d.device_id
            WHERE d.owner_user_id = :uid
            ORDER BY d.created_at DESC
        ');
        $stmt->execute(['uid' => $userId]);
        return $stmt->fetchAll();
    }

    public function getAllDevicesRaw(): array
    {
        return $this->db->query('
            SELECT d.*, u.full_name AS owner_name, u.email AS owner_email,
                   w.warranty_provider, w.warranty_type, w.warranty_start_date,
                   w.warranty_expiry_date, w.coverage_summary, w.support_url, w.status AS warranty_raw_status
            FROM device_information d
            LEFT JOIN users u ON u.id = d.owner_user_id
            LEFT JOIN warranty_records w ON w.device_id = d.device_id
            ORDER BY d.created_at DESC
        ')->fetchAll();
    }

    public function getRecentChecks(int $limit = 80): array
    {
        $stmt = $this->db->prepare('
            SELECT dc.*, u.full_name
            FROM device_checks dc
            LEFT JOIN users u ON u.id = dc.user_id
            ORDER BY dc.checked_at DESC
            LIMIT :lim
        ');
        $stmt->bindValue('lim', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return array_map(fn($c) => [
            'check_id' => (int)$c['check_id'],
            'identifier_type' => $c['identifier_type'],
            'identifier_value' => $c['identifier_value'],
            'luhn_valid' => $c['luhn_valid'] === null ? null : (bool)$c['luhn_valid'],
            'tac_code' => $c['tac_code'] ?? '',
            'lookup_source' => $c['lookup_source'],
            'matched_device_id' => $c['matched_device_id'] !== null ? (int)$c['matched_device_id'] : null,
            'actor_name' => $c['full_name'] ?? 'Guest',
            'checked_at' => $c['checked_at'],
        ], $stmt->fetchAll());
    }

    public function upsertDevice(array $data): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO device_information (
                identifier_type, identifier_value, order_id, owner_user_id,
                brand_name, model_name, model_number, manufacturer, condition, purchase_date, created_by
            ) VALUES (
                :type, :val, :oid, :owner, :brand, :model, NULLIF(:mnum, \'\'), :mfr, :cond, :pdate, :actor
            )
            ON CONFLICT (identifier_value) DO UPDATE SET
                brand_name = EXCLUDED.brand_name,
                model_name = EXCLUDED.model_name,
                model_number = EXCLUDED.model_number,
                condition = EXCLUDED.condition,
                order_id = EXCLUDED.order_id,
                owner_user_id = COALESCE(EXCLUDED.owner_user_id, device_information.owner_user_id),
                purchase_date = EXCLUDED.purchase_date
            RETURNING device_id
        ');
        $stmt->execute($data);
        return (int)$stmt->fetchColumn();
    }

    public function upsertWarranty(array $data): void
    {
        $this->db->prepare('
            INSERT INTO warranty_records (
                device_id, warranty_provider, warranty_type, warranty_start_date,
                warranty_expiry_date, coverage_summary, support_url, status
            ) VALUES (
                :did, :prov, :wtype, :wstart, :wexp, :cov, NULLIF(:surl, \'\'), :st
            )
            ON CONFLICT (device_id) DO UPDATE SET
                warranty_provider = EXCLUDED.warranty_provider,
                warranty_type = EXCLUDED.warranty_type,
                warranty_start_date = EXCLUDED.warranty_start_date,
                warranty_expiry_date = EXCLUDED.warranty_expiry_date,
                coverage_summary = EXCLUDED.coverage_summary,
                support_url = EXCLUDED.support_url,
                status = EXCLUDED.status
        ')->execute($data);
    }

    public function deleteDevice(int $deviceId): void
    {
        $this->db->prepare('DELETE FROM device_information WHERE device_id = :id')->execute(['id' => $deviceId]);
    }
}
