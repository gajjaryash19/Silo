<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod('POST');
$userId = AuthMiddleware::requireAuth();
AuthMiddleware::checkCSRF();

$data = getRequestData();
$productId = (int)($data['product_id'] ?? 0);
$rating = (int)($data['rating'] ?? 5);
$comment = sanitizeText((string)($data['comment'] ?? ''));

if ($productId <= 0) {
    jsonResponse(false, 'Invalid product selection.', [], 400);
}
if ($rating < 1 || $rating > 5) {
    jsonResponse(false, 'Rating must be between 1 and 5 stars.', [], 400);
}
if ($comment === '') {
    jsonResponse(false, 'Please write a comment for your review.', [], 400);
}

try {
    $db = getDatabaseConnection();
    $exists = $db->prepare('SELECT 1 FROM products WHERE product_id = :id');
    $exists->execute(['id' => $productId]);
    if (!$exists->fetchColumn()) {
        jsonResponse(false, 'Product not found.', [], 404);
    }

    $db->prepare("
        INSERT INTO reviews (product_id, user_id, rating, comment, status)
        VALUES (:pid, :uid, :rating, :comment, 'pending')
    ")->execute([
        'pid' => $productId,
        'uid' => $userId,
        'rating' => $rating,
        'comment' => $comment,
    ]);
    jsonResponse(true, 'Review submitted and pending admin approval.');
} catch (PDOException $e) {
    error_log('Reviews API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to save your review.', [], 500);
}
