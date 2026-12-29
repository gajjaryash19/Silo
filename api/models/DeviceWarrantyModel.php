<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/core/bootstrap.php';

class DeviceWarrantyModel
{
    private PDO $db;

    public const MANUFACTURER_RESOURCES = [
        [
            'brand' => 'Apple',
            'identifiers' => 'IMEI (iPhone / cellular iPad & Watch) or Serial Number (Mac, Wi-Fi iPad, AirPods, AirTag)',
            'instructions' => 'Find Serial/IMEI in Settings > General > About, on the original box, or dial *#06# on cellular devices.',
            'url' => 'https://checkcoverage.apple.com/',
        ],
        [
            'brand' => 'Samsung',
            'identifiers' => 'IMEI (Galaxy phones / cellular Watch & Tab) or Serial Number (Galaxy Book, Buds, Wi-Fi Tab)',
            'instructions' => 'Dial *#06# for IMEI, or open Settings > About phone/device > Status information.',
            'url' => 'https://www.samsung.com/in/support/warranty/',
        ],
        [
            'brand' => 'Google',
            'identifiers' => 'IMEI (Pixel phones / LTE Watch) or Serial Number (Pixel Tablet, Pixel Buds)',
            'instructions' => 'Dial *#06# or check Settings > About phone > IMEI, or inspect the charging case lid for Buds.',
            'url' => 'https://store.google.com/repair',
        ],
    ];

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? getDatabaseConnection();
    }

    public static function validateImeiLuhn(string $imei): bool
    {
        if (!preg_match('/^[0-9]{15}$/', $imei)) {
            return false;
        }
        $sum = 0;
        for ($i = 0; $i < 15; $i++) {
            $digit = (int)$imei[$i];
            if ($i % 2 === 1) {
                $digit *= 2;
                if ($digit > 9) {
                    $digit -= 9;
                }
            }
            $sum += $digit;
        }
        return ($sum % 10) === 0;
    }

    public static function normalizeIdentifier(string $raw, string $type): string
    {
        $clean = strtoupper(trim($raw));
        if ($type === 'imei') {
            return preg_replace('/[^0-9]/', '', $clean) ?? '';
        }
        return preg_replace('/[^A-Z0-9-]/', '', $clean) ?? '';
    }

    public static function computeWarrantyStatus(?string $expiryDate, string $storedStatus = 'active'): array
    {
        if ($storedStatus === 'void') {
            return ['status' => 'Void', 'days_remaining' => null];
        }
        if ($storedStatus === 'pending' || !$expiryDate) {
            return ['status' => 'Pending Activation', 'days_remaining' => null];
        }
        $expTs = strtotime($expiryDate . ' 23:59:59 UTC');
        if ($expTs === false) {
            return ['status' => ucfirst($storedStatus), 'days_remaining' => null];
        }
        $days = (int)floor(($expTs - time()) / 86400);
        if ($days < 0) {
            return ['status' => 'Expired', 'days_remaining' => $days];
        }
        if ($days <= 30) {
            return ['status' => 'Expiring Soon', 'days_remaining' => $days];
        }
        return ['status' => 'Active', 'days_remaining' => $days];
    }

    public function lookup(string $rawIdentifier, string $requestedType = 'auto', ?int $userId = null): array
    {
        $trimmed = strtoupper(trim($rawIdentifier));
        $digitsOnly = preg_replace('/[^0-9]/', '', $trimmed) ?? '';

        if ($requestedType === 'auto') {
            $type = (strlen($digitsOnly) === 15 && preg_match('/^[0-9\s-]+$/', $trimmed)) ? 'imei' : 'serial';
        } else {
            $type = $requestedType === 'imei' ? 'imei' : 'serial';
        }

        $identifier = self::normalizeIdentifier($trimmed, $type);
        $luhnValid = null;
        $tacCode = null;

        if ($type === 'imei') {
            if (!preg_match('/^[0-9]{15}$/', $identifier)) {
                return [
                    'ok' => false,
                    'message' => 'An IMEI must be exactly 15 numeric digits. For laptops, Wi-Fi tablets, earbuds, or smart tags, switch to Serial Number lookup.',
                ];
            }
            $luhnValid = self::validateImeiLuhn($identifier);
            $tacCode = substr($identifier, 0, 8);
        } elseif (strlen($identifier) < 6 || strlen($identifier) > 32) {
            return [
                'ok' => false,
                'message' => 'Enter a valid serial number between 6 and 32 alphanumeric characters.',
            ];
        }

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
        $row = $stmt->fetch();

        $matchedDeviceId = $row ? (int)$row['device_id'] : null;
        $source = $row ? 'internal_registry' : 'not_found';

        // Audit every lookup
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

        $device = null;
        if ($row) {
            $specs = is_array($row['specifications'])
                ? $row['specifications']
                : (json_decode((string)$row['specifications'], true) ?: []);
            $wState = self::computeWarrantyStatus(
                $row['warranty_expiry_date'] ?? null,
                (string)($row['warranty_raw_status'] ?? 'pending')
            );
            $device = [
                'device_id' => (int)$row['device_id'],
                'identifier_type' => $row['identifier_type'],
                'identifier_value' => $row['identifier_value'],
                'product_id' => $row['product_id'] !== null ? (int)$row['product_id'] : null,
                'catalog_product_name' => $row['catalog_product_name'] ?? null,
                'brand_name' => $row['brand_name'],
                'model_name' => $row['model_name'],
                'model_number' => $row['model_number'] ?? '',
                'manufacturer' => $row['manufacturer'] ?: $row['brand_name'],
                'condition' => $row['condition'] ?? 'New',
                'specifications' => $specs,
                'purchase_date' => $row['purchase_date'] ?? null,
                'verified_in_silo_registry' => true,
                'warranty' => $row['warranty_id'] ? [
                    'warranty_provider' => $row['warranty_provider'],
                    'warranty_type' => $row['warranty_type'],
                    'warranty_start_date' => $row['warranty_start_date'],
                    'warranty_expiry_date' => $row['warranty_expiry_date'],
                    'coverage_summary' => $row['coverage_summary'] ?? '',
                    'support_url' => $row['support_url'] ?? '',
                    'status' => $wState['status'],
                    'days_remaining' => $wState['days_remaining'],
                ] : null,
            ];
        }

        return [
            'ok' => true,
            'found' => (bool)$row,
            'lookup_source' => $source,
            'identifier_type' => $type,
            'identifier_value' => $identifier,
            'luhn_valid' => $luhnValid,
            'tac_code' => $tacCode,
            'device' => $device,
            'manufacturer_resources' => self::MANUFACTURER_RESOURCES,
            'note' => $row
                ? 'Verified against the Silo authorized device registry.'
                : 'No record found in Silo\'s internal sold-device registry. Third-party manufacturer warranty APIs are not connected in this environment—use the official brand links below to verify warranty directly.',
        ];
    }

    public function getUserDevices(int $userId): array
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
        return array_map(function ($r) {
            $wState = self::computeWarrantyStatus(
                $r['warranty_expiry_date'] ?? null,
                (string)($r['warranty_raw_status'] ?? 'pending')
            );
            return [
                'device_id' => (int)$r['device_id'],
                'identifier_type' => $r['identifier_type'],
                'identifier_value' => $r['identifier_value'],
                'brand_name' => $r['brand_name'],
                'model_name' => $r['model_name'],
                'model_number' => $r['model_number'] ?? '',
                'condition' => $r['condition'],
                'purchase_date' => $r['purchase_date'],
                'order_id' => $r['order_id'] !== null ? (int)$r['order_id'] : null,
                'warranty_provider' => $r['warranty_provider'] ?? '',
                'warranty_type' => $r['warranty_type'] ?? '',
                'warranty_start_date' => $r['warranty_start_date'],
                'warranty_expiry_date' => $r['warranty_expiry_date'],
                'warranty_status' => $wState['status'],
                'days_remaining' => $wState['days_remaining'],
                'coverage_summary' => $r['coverage_summary'] ?? '',
                'support_url' => $r['support_url'] ?? '',
            ];
        }, $stmt->fetchAll());
    }
}
