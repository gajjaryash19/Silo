<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/DeviceWarrantyModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
secureSessionStart();

try {
    $model = new DeviceWarrantyModel();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $q = trim((string)($_GET['identifier'] ?? $_GET['imei'] ?? $_GET['serial'] ?? ''));
        $type = trim((string)($_GET['type'] ?? 'auto'));
        if ($q === '') {
            jsonResponse(true, 'Device checker ready.', [
                'manufacturer_resources' => DeviceWarrantyModel::MANUFACTURER_RESOURCES,
            ]);
        }
        $uid = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
        $res = $model->lookup($q, $type, $uid);
        if (!$res['ok']) {
            jsonResponse(false, $res['message'], [], 400);
        }
        jsonResponse(true, $res['note'], $res);
    }

    // Simple session-based rate limit for lookups (max 30 / minute)
    $now = time();
    $window = $_SESSION['device_check_hits'] ?? [];
    $window = array_values(array_filter($window, fn($t) => ($now - (int)$t) < 60));
    if (count($window) >= 30) {
        jsonResponse(false, 'Too many device lookups. Please wait a minute and try again.', [], 429);
    }
    $window[] = $now;
    $_SESSION['device_check_hits'] = $window;

    $data = getRequestData();
    $identifier = trim((string)($data['identifier'] ?? ''));
    $type = trim((string)($data['type'] ?? 'auto'));
    if ($identifier === '') {
        jsonResponse(false, 'Enter an IMEI number or serial number.', [], 400);
    }

    $uid = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
    $res = $model->lookup($identifier, $type, $uid);
    if (!$res['ok']) {
        jsonResponse(false, $res['message'], [], 400);
    }
    jsonResponse(true, $res['note'], $res);
} catch (PDOException $e) {
    error_log('Device check API error: ' . $e->getMessage());
    jsonResponse(false, 'Unable to complete device lookup right now.', [], 500);
}
