<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/BrandModel.php';
require_once __DIR__ . '/models/ProductModel.php';

AuthMiddleware::requireMethod('GET');
secureSessionStart();

try {
    $db = getDatabaseConnection();
    $brands = (new BrandModel())->getAll(12);
    $productModel = new ProductModel();
    $featured = $productModel->getCatalog(['limit' => 8, 'sort' => 'newest']);
    $showcasePhones = $productModel->getCatalog(['limit' => 6, 'category' => 'phones', 'sort' => 'newest']);

    $revStmt = $db->query("
        SELECT r.review_id, r.comment, r.rating, r.created_at, u.full_name, p.product_name
        FROM reviews r
        INNER JOIN users u ON r.user_id = u.id
        INNER JOIN products p ON r.product_id = p.product_id
        WHERE r.status = 'approved' AND r.rating >= 4
        ORDER BY r.created_at DESC
        LIMIT 3
    ");
    $reviews = array_map(fn($r) => [
        'review_id' => (int)$r['review_id'],
        'comment' => $r['comment'] ?? '',
        'rating' => (int)$r['rating'],
        'full_name' => $r['full_name'],
        'product_name' => $r['product_name'],
        'created_at' => $r['created_at'],
    ], $revStmt->fetchAll());

    $wishlistIds = [];
    if (isset($_SESSION['user_id'])) {
        $wishStmt = $db->prepare('SELECT product_id FROM wishlist WHERE user_id = :uid');
        $wishStmt->execute(['uid' => (int)$_SESSION['user_id']]);
        $wishlistIds = array_map('intval', $wishStmt->fetchAll(PDO::FETCH_COLUMN));
    }

    jsonResponse(true, 'Home data retrieved.', [
        'brands' => $brands,
        'featured_products' => $featured,
        'showcase_phones' => $showcasePhones,
        'reviews' => $reviews,
        'wishlist_ids' => $wishlistIds,
    ]);
} catch (PDOException $e) {
    error_log('Home API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load homepage data.', [], 500);
}
