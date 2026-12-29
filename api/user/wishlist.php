<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->prepare('
            SELECT w.wishlist_item_id, w.added_at, p.product_id, p.product_name, b.brand_name,
                   (SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.product_id) AS starting_price,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS image_url
            FROM wishlist w
            INNER JOIN products p ON w.product_id = p.product_id
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            WHERE w.user_id = :uid
            ORDER BY w.added_at DESC
        ');
        $stmt->execute(['uid' => $userId]);
        $items = array_map(fn($r) => [
            'wishlist_item_id' => (int)$r['wishlist_item_id'],
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'brand_name' => $r['brand_name'] ?? '',
            'starting_price' => $r['starting_price'] !== null ? (float)$r['starting_price'] : 0.0,
            'image_src' => resolveProductImageUrl($r['image_url']),
            'added_at' => $r['added_at'],
        ], $stmt->fetchAll());
        jsonResponse(true, 'Wishlist loaded.', ['items' => $items]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $productId = (int)($data['product_id'] ?? 0);
    if ($productId <= 0) {
        jsonResponse(false, 'Invalid product selection.', [], 400);
    }

    $exists = $db->prepare('SELECT 1 FROM products WHERE product_id = :id');
    $exists->execute(['id' => $productId]);
    if (!$exists->fetchColumn()) {
        jsonResponse(false, 'Product not found.', [], 404);
    }

    $check = $db->prepare('SELECT wishlist_item_id FROM wishlist WHERE user_id = :uid AND product_id = :pid');
    $check->execute(['uid' => $userId, 'pid' => $productId]);
    $item = $check->fetch();

    if ($item) {
        $db->prepare('DELETE FROM wishlist WHERE wishlist_item_id = :id')->execute(['id' => (int)$item['wishlist_item_id']]);
        jsonResponse(true, 'Removed from wishlist.', ['added' => false]);
    }

    $db->prepare('INSERT INTO wishlist (user_id, product_id) VALUES (:uid, :pid)')->execute([
        'uid' => $userId,
        'pid' => $productId,
    ]);
    jsonResponse(true, 'Added to wishlist.', ['added' => true]);
} catch (PDOException $e) {
    error_log('Wishlist API error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while updating wishlist.', [], 500);
}
