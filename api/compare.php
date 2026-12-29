<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/ProductModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
secureSessionStart();

$db = getDatabaseConnection();
$productModel = new ProductModel();
$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;

function buildComparisonPayload(PDO $db, ProductModel $pm, array $ids): array
{
    $cleanIds = array_slice(array_values(array_unique(array_filter(array_map('intval', $ids), fn($v) => $v > 0))), 0, 4);
    $products = [];
    $allSpecKeys = [];

    foreach ($cleanIds as $pid) {
        $detail = $pm->findDetail($pid, false);
        if (!$detail) continue;

        $prices = array_column($detail['variants'], 'price');
        $mrps = array_filter(array_column($detail['variants'], 'mrp'), fn($m) => $m !== null);
        $totalStock = array_sum(array_column($detail['variants'], 'stock_quantity'));
        $thumb = $detail['images'][0]['image_src'] ?? null;
        $specs = is_array($detail['specifications']) ? $detail['specifications'] : [];
        foreach (array_keys($specs) as $k) {
            if (!in_array($k, $allSpecKeys, true)) {
                $allSpecKeys[] = $k;
            }
        }

        $products[] = [
            'product_id' => $detail['product_id'],
            'product_name' => $detail['product_name'],
            'brand_name' => $detail['brand_name'],
            'category_name' => $detail['category_name'],
            'condition' => $detail['condition'] ?? 'New',
            'image_src' => $thumb,
            'min_price' => $prices ? min($prices) : 0,
            'max_price' => $prices ? max($prices) : 0,
            'min_mrp' => $mrps ? min($mrps) : null,
            'total_stock' => $totalStock,
            'avg_rating' => $detail['avg_rating'],
            'review_count' => $detail['review_count'],
            'variant_count' => count($detail['variants']),
            'colors' => array_values(array_unique(array_filter(array_column($detail['variants'], 'color')))),
            'specifications' => $specs,
        ];
    }

    sort($allSpecKeys);
    return [
        'ids' => array_column($products, 'product_id'),
        'products' => $products,
        'spec_keys' => $allSpecKeys,
    ];
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $rawIds = trim((string)($_GET['ids'] ?? ''));
        if ($rawIds !== '') {
            $ids = explode(',', $rawIds);
        } elseif ($userId !== null) {
            $stmt = $db->prepare('SELECT product_id FROM product_comparisons WHERE user_id = :uid ORDER BY added_at ASC LIMIT 4');
            $stmt->execute(['uid' => $userId]);
            $ids = $stmt->fetchAll(PDO::FETCH_COLUMN);
        } else {
            $ids = [];
        }

        $catalog = $productModel->getCatalog(['sort' => 'name', 'limit' => 80]);
        $payload = buildComparisonPayload($db, $productModel, $ids);
        $payload['catalog'] = array_map(fn($p) => [
            'product_id' => $p['product_id'],
            'product_name' => $p['product_name'],
            'brand_name' => $p['brand_name'],
            'category_name' => $p['category_name'],
            'starting_price' => $p['starting_price'],
            'image_src' => $p['image_src'],
        ], $catalog);
        jsonResponse(true, 'Comparison loaded.', $payload);
    }

    $uid = AuthMiddleware::requireAuth();
    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));
    $productId = (int)($data['product_id'] ?? 0);

    if ($action === 'add') {
        if ($productId <= 0) jsonResponse(false, 'Valid product ID required.', [], 400);
        $cnt = (int)$db->query("SELECT COUNT(*) FROM product_comparisons WHERE user_id = {$uid}")->fetchColumn();
        $exists = $db->prepare('SELECT 1 FROM product_comparisons WHERE user_id = :uid AND product_id = :pid');
        $exists->execute(['uid' => $uid, 'pid' => $productId]);
        if (!$exists->fetchColumn() && $cnt >= 4) {
            jsonResponse(false, 'You can compare up to 4 products at a time.', [], 400);
        }
        $db->prepare('INSERT INTO product_comparisons (user_id, product_id) VALUES (:uid, :pid) ON CONFLICT DO NOTHING')
            ->execute(['uid' => $uid, 'pid' => $productId]);
        jsonResponse(true, 'Added to comparison.');
    }

    if ($action === 'remove') {
        if ($productId <= 0) jsonResponse(false, 'Valid product ID required.', [], 400);
        $db->prepare('DELETE FROM product_comparisons WHERE user_id = :uid AND product_id = :pid')
            ->execute(['uid' => $uid, 'pid' => $productId]);
        jsonResponse(true, 'Removed from comparison.');
    }

    if ($action === 'clear') {
        $db->prepare('DELETE FROM product_comparisons WHERE user_id = :uid')->execute(['uid' => $uid]);
        jsonResponse(true, 'Comparison cleared.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Compare API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load comparison.', [], 500);
}
