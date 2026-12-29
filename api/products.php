<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/ProductModel.php';
require_once __DIR__ . '/models/BrandModel.php';
require_once __DIR__ . '/models/CategoryModel.php';

AuthMiddleware::requireMethod('GET');
secureSessionStart();

try {
    $db = getDatabaseConnection();
    $productModel = new ProductModel();
    $userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;

    if (isset($_GET['id'])) {
        $productId = (int)$_GET['id'];
        if ($productId <= 0) {
            jsonResponse(false, 'Invalid product ID.', [], 400);
        }
        $product = $productModel->findDetail($productId, false);
        if (!$product) {
            jsonResponse(false, 'Product not found.', [], 404);
        }
        $isWishlisted = false;
        if ($userId !== null) {
            $w = $db->prepare('SELECT 1 FROM wishlist WHERE user_id = :uid AND product_id = :pid');
            $w->execute(['uid' => $userId, 'pid' => $productId]);
            $isWishlisted = (bool)$w->fetchColumn();
        }
        jsonResponse(true, 'Product retrieved.', [
            'product' => $product,
            'is_wishlisted' => $isWishlisted,
        ]);
    }

    $filters = [
        'search' => trim((string)($_GET['search'] ?? '')),
        'brand' => trim((string)($_GET['brand'] ?? '')),
        'category' => trim((string)($_GET['category'] ?? '')),
        'sort' => trim((string)($_GET['sort'] ?? 'newest')),
        'min_price' => $_GET['min_price'] ?? null,
        'max_price' => $_GET['max_price'] ?? null,
    ];

    $products = $productModel->getCatalog($filters);
    $brands = (new BrandModel())->getAll();
    $categories = (new CategoryModel())->getAll();

    $wishlistIds = [];
    if ($userId !== null) {
        $wishStmt = $db->prepare('SELECT product_id FROM wishlist WHERE user_id = :uid');
        $wishStmt->execute(['uid' => $userId]);
        $wishlistIds = array_map('intval', $wishStmt->fetchAll(PDO::FETCH_COLUMN));
    }

    jsonResponse(true, 'Products retrieved.', [
        'products' => $products,
        'brands' => $brands,
        'categories' => $categories,
        'wishlist_ids' => $wishlistIds,
    ]);
} catch (PDOException $e) {
    error_log('Products API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load products.', [], 500);
}
