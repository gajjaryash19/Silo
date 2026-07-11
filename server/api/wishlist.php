<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

// Start secure session to access $_SESSION
secureSessionStart();

// 1. Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    jsonResponse(false, 'Please sign in to add items to your wishlist.', ['login_required' => true], 401);
}

// 2. Validate CSRF token
AuthMiddleware::checkCSRF();

$userId = $_SESSION['user_id'];
$productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;
$action = isset($_POST['action']) ? trim($_POST['action']) : 'toggle';

if ($productId <= 0) {
    jsonResponse(false, 'Invalid product selection.', [], 400);
}

try {
    $db = getDatabaseConnection();

    // Check if the product exists
    $prodCheck = $db->prepare("SELECT product_id FROM products WHERE product_id = :id");
    $prodCheck->execute(['id' => $productId]);
    if (!$prodCheck->fetch()) {
        jsonResponse(false, 'Product not found.', [], 404);
    }

    if ($action === 'toggle') {
        // Check if already wishlisted
        $checkStmt = $db->prepare("SELECT wishlist_item_id FROM wishlist WHERE user_id = :user_id AND product_id = :product_id");
        $checkStmt->execute([
            'user_id' => $userId,
            'product_id' => $productId
        ]);
        $wishlistItem = $checkStmt->fetch();

        if ($wishlistItem) {
            // Remove from wishlist
            $deleteStmt = $db->prepare("DELETE FROM wishlist WHERE wishlist_item_id = :id");
            $deleteStmt->execute(['id' => $wishlistItem['wishlist_item_id']]);
            
            jsonResponse(true, 'Product removed from your wishlist.', ['added' => false]);
        } else {
            // Add to wishlist
            $insertStmt = $db->prepare("INSERT INTO wishlist (user_id, product_id) VALUES (:user_id, :product_id)");
            $insertStmt->execute([
                'user_id' => $userId,
                'product_id' => $productId
            ]);

            jsonResponse(true, 'Product added to your wishlist.', ['added' => true]);
        }
    } else {
        jsonResponse(false, 'Invalid command action parameters.', [], 400);
    }

} catch (PDOException $e) {
    error_log("Wishlist API error: " . $e->getMessage());
    jsonResponse(false, 'A database error occurred. Please try again.', [], 500);
}
