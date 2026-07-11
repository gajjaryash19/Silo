<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

// 1. Check CSRF
AuthMiddleware::checkCSRF();

// 2. Require Authentication (user must be logged in to review)
if (!isset($_SESSION['user_id'])) {
    jsonResponse(false, 'You must be signed in to submit a review.', [], 401);
}

$userId = $_SESSION['user_id'];
$productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;
$rating = isset($_POST['rating']) ? (int)$_POST['rating'] : 5;
$comment = isset($_POST['comment']) ? sanitizeInput($_POST['comment']) : '';

if ($productId <= 0) {
    jsonResponse(false, 'Invalid product selection.', [], 400);
}

if ($rating < 1 || $rating > 5) {
    jsonResponse(false, 'Rating must be between 1 and 5 stars.', [], 400);
}

if (empty($comment)) {
    jsonResponse(false, 'Please write a comment for your review.', [], 400);
}

try {
    $db = getDatabaseConnection();
    
    // Check if the product exists
    $prodCheck = $db->prepare("SELECT product_id FROM products WHERE product_id = :id");
    $prodCheck->execute(['id' => $productId]);
    if (!$prodCheck->fetch()) {
        jsonResponse(false, 'Product not found.', [], 404);
    }

    // Insert the review with 'pending' status
    $stmt = $db->prepare("
        INSERT INTO reviews (product_id, user_id, rating, comment, status) 
        VALUES (:product_id, :user_id, :rating, :comment, 'pending')
    ");
    $stmt->execute([
        'product_id' => $productId,
        'user_id' => $userId,
        'rating' => $rating,
        'comment' => $comment
    ]);

    jsonResponse(true, 'Your review has been submitted and is pending approval by an administrator.');
} catch (PDOException $e) {
    error_log("Submit review DB error: " . $e->getMessage());
    jsonResponse(false, 'Database error. Failed to save your review.', [], 500);
}
