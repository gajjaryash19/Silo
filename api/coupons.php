<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/CommerceModel.php';

AuthMiddleware::requireMethod('POST');
$userId = AuthMiddleware::requireAuth();
AuthMiddleware::checkCSRF();

$data = getRequestData();
$code = trim((string)($data['code'] ?? ''));

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare('
        SELECT COALESCE(SUM(pv.price * c.quantity), 0) AS subtotal
        FROM cart c
        INNER JOIN product_variants pv ON pv.variant_id = c.variant_id
        WHERE c.user_id = :uid
    ');
    $stmt->execute(['uid' => $userId]);
    $subtotal = (float)$stmt->fetchColumn();

    if ($subtotal <= 0) {
        jsonResponse(false, 'Your cart is empty.', [], 400);
    }

    $result = (new CommerceModel($db))->validateCoupon($code, $subtotal, $userId);
    if (!$result['valid']) {
        jsonResponse(false, $result['message'], ['valid' => false], 400);
    }

    jsonResponse(true, $result['message'], $result);
} catch (PDOException $e) {
    error_log('Coupons API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to validate coupon.', [], 500);
}
