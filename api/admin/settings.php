<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('settings.manage');
$db = getDatabaseConnection();

function loadSettingsMap(PDO $db): array
{
    $rows = $db->query('SELECT setting_key, setting_value, setting_group, description, updated_at FROM website_settings ORDER BY setting_key ASC')->fetchAll();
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

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        jsonResponse(true, 'Settings loaded.', ['settings' => loadSettingsMap($db)]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $key = trim((string)($data['setting_key'] ?? ''));
    $value = $data['setting_value'] ?? null;

    if (!in_array($key, ['store_identity', 'gst_config', 'shipping_config'], true) || !is_array($value)) {
        jsonResponse(false, 'Valid setting key and object value are required.', [], 400);
    }

    if ($key === 'store_identity') {
        $clean = [
            'store_name' => sanitizeText((string)($value['store_name'] ?? 'Silo')) ?: 'Silo',
            'tagline' => sanitizeText((string)($value['tagline'] ?? '')),
            'support_email' => sanitizeText((string)($value['support_email'] ?? '')),
            'support_phone' => sanitizeText((string)($value['support_phone'] ?? '')),
            'registered_address' => sanitizeText((string)($value['registered_address'] ?? '')),
        ];
        if ($clean['support_email'] !== '' && !filter_var($clean['support_email'], FILTER_VALIDATE_EMAIL)) {
            jsonResponse(false, 'Support email format is invalid.', [], 400);
        }
        $group = 'general';
    } elseif ($key === 'gst_config') {
        $gstin = strtoupper(trim((string)($value['seller_gstin'] ?? '')));
        if ($gstin !== '' && !preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/', $gstin)) {
            jsonResponse(false, 'Seller GSTIN must be a valid 15-character GSTIN format (or leave blank until finalized).', [], 400);
        }
        $stateCode = trim((string)($value['registered_state_code'] ?? ''));
        if ($stateCode !== '' && !preg_match('/^[0-9]{2}$/', $stateCode)) {
            jsonResponse(false, 'Registered state code must be a 2-digit GST state code (e.g. 24).', [], 400);
        }
        $rate = (float)($value['default_gst_rate'] ?? 18);
        if ($rate < 0 || $rate > 28) {
            jsonResponse(false, 'Default GST rate must be between 0% and 28%.', [], 400);
        }
        $clean = [
            'legal_entity_name' => sanitizeText((string)($value['legal_entity_name'] ?? '')),
            'seller_gstin' => $gstin,
            'registered_state' => sanitizeText((string)($value['registered_state'] ?? '')),
            'registered_state_code' => $stateCode,
            'default_gst_rate' => $rate,
            'invoice_prefix' => strtoupper(preg_replace('/[^A-Za-z0-9\/-]/', '', (string)($value['invoice_prefix'] ?? 'SILO')) ?: 'SILO'),
            'prices_include_gst' => filter_var($value['prices_include_gst'] ?? true, FILTER_VALIDATE_BOOLEAN),
            'gst_enabled' => filter_var($value['gst_enabled'] ?? true, FILTER_VALIDATE_BOOLEAN),
        ];
        $group = 'tax';
    } else {
        $threshold = max(0, (float)($value['free_shipping_threshold'] ?? 1999));
        $fee = max(0, (float)($value['flat_shipping_fee'] ?? 150));
        $returnDays = max(0, min(90, (int)($value['return_window_days'] ?? 7)));
        $clean = [
            'free_shipping_threshold' => $threshold,
            'flat_shipping_fee' => $fee,
            'currency' => 'INR',
            'return_window_days' => $returnDays,
        ];
        $group = 'shipping';
    }

    $stmt = $db->prepare('
        INSERT INTO website_settings (setting_key, setting_value, setting_group, updated_by, updated_at)
        VALUES (:key, :val::jsonb, :group, :uid, CURRENT_TIMESTAMP)
        ON CONFLICT (setting_key) DO UPDATE SET
            setting_value = EXCLUDED.setting_value,
            updated_by = EXCLUDED.updated_by,
            updated_at = CURRENT_TIMESTAMP
    ');
    $stmt->execute([
        'key' => $key,
        'val' => json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        'group' => $group,
        'uid' => $actorId,
    ]);

    logActivity($actorId, 'settings.updated', 'website_settings', $key, ['group' => $group]);
    jsonResponse(true, 'Settings saved successfully.', ['settings' => loadSettingsMap($db)]);
} catch (PDOException $e) {
    error_log('Admin settings error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while saving settings.', [], 500);
}
