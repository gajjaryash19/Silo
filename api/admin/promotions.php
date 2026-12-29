<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('promotions.manage');
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $rows = $db->query('SELECT * FROM coupons ORDER BY created_at DESC, coupon_id DESC')->fetchAll();
        $coupons = array_map(fn($c) => [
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
        ], $rows);
        jsonResponse(true, 'Coupons loaded.', ['coupons' => $coupons]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'save') {
        $id = (int)($data['coupon_id'] ?? 0);
        $code = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)($data['code'] ?? ''))) ?: '');
        $title = sanitizeText((string)($data['title'] ?? ''));
        $desc = sanitizeText((string)($data['description'] ?? ''));
        $type = ($data['discount_type'] ?? 'percent') === 'fixed' ? 'fixed' : 'percent';
        $val = (float)($data['discount_value'] ?? 0);
        $minOrder = max(0.0, (float)($data['min_order_amount'] ?? 0));
        $maxDisc = isset($data['max_discount_amount']) && $data['max_discount_amount'] !== '' ? max(0.0, (float)$data['max_discount_amount']) : null;
        $usageLimit = isset($data['usage_limit']) && $data['usage_limit'] !== '' ? max(1, (int)$data['usage_limit']) : null;
        $perUserLimit = max(1, (int)($data['per_user_limit'] ?? 1));
        $expiresAt = !empty($data['expires_at']) ? trim((string)$data['expires_at']) : null;
        $active = filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if ($code === '' || $title === '' || $val <= 0) {
            jsonResponse(false, 'Coupon code, title, and positive discount value are required.', [], 400);
        }
        if ($type === 'percent' && $val > 90) {
            jsonResponse(false, 'Percentage discount cannot exceed 90%.', [], 400);
        }

        if ($id > 0) {
            $stmt = $db->prepare('
                UPDATE coupons
                SET code=:code, title=:title, description=:desc, discount_type=:type, discount_value=:val,
                    min_order_amount=:min_o, max_discount_amount=:max_d, usage_limit=:ulim,
                    per_user_limit=:plim, expires_at=:exp, is_active=:act
                WHERE coupon_id=:id
            ');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $db->prepare('
                INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, per_user_limit, expires_at, is_active)
                VALUES (:code, :title, :desc, :type, :val, :min_o, :max_d, :ulim, :plim, :exp, :act)
                RETURNING coupon_id
            ');
        }
        $stmt->bindValue('code', $code);
        $stmt->bindValue('title', $title);
        $stmt->bindValue('desc', $desc);
        $stmt->bindValue('type', $type);
        $stmt->bindValue('val', $val);
        $stmt->bindValue('min_o', $minOrder);
        $stmt->bindValue('max_d', $maxDisc, $maxDisc === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('ulim', $usageLimit, $usageLimit === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue('plim', $perUserLimit, PDO::PARAM_INT);
        $stmt->bindValue('exp', $expiresAt, $expiresAt === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('act', $active, PDO::PARAM_BOOL);
        $stmt->execute();
        $outId = $id > 0 ? $id : (int)$stmt->fetchColumn();
        logActivity($actorId, 'coupon.saved', 'coupon', $outId, ['code' => $code, 'active' => $active]);
        jsonResponse(true, 'Coupon saved.', ['coupon_id' => $outId]);
    }

    if ($action === 'delete') {
        $id = (int)($data['coupon_id'] ?? 0);
        if ($id <= 0) jsonResponse(false, 'Invalid coupon ID.', [], 400);
        $db->prepare('DELETE FROM coupons WHERE coupon_id = :id')->execute(['id' => $id]);
        logActivity($actorId, 'coupon.deleted', 'coupon', $id);
        jsonResponse(true, 'Coupon deleted.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin promotions error: ' . $e->getMessage());
    if ($e->getCode() === '23505') {
        jsonResponse(false, 'A coupon with this code already exists.', [], 400);
    }
    jsonResponse(false, 'Database error while managing coupons.', [], 500);
}
