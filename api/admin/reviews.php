<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/models/ReviewModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
AuthMiddleware::requirePermission('reviews.moderate');

$model = new ReviewModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $reviews = $model->getAll([
            'status' => trim((string)($_GET['status'] ?? '')),
            'search' => trim((string)($_GET['search'] ?? '')),
        ]);
        jsonResponse(true, 'Reviews loaded.', ['reviews' => $reviews]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $reviewId = (int)($data['review_id'] ?? 0);
    $action = trim((string)($data['action'] ?? ''));

    if ($reviewId <= 0 || $action === '') {
        jsonResponse(false, 'Review ID and action are required.', [], 400);
    }

    if ($action === 'approve') {
        $model->updateStatus($reviewId, 'approved');
        jsonResponse(true, 'Review approved.');
    }
    if ($action === 'reject') {
        $model->updateStatus($reviewId, 'rejected');
        jsonResponse(true, 'Review rejected.');
    }
    if ($action === 'delete') {
        $model->delete($reviewId);
        jsonResponse(true, 'Review deleted.');
    }

    jsonResponse(false, 'Invalid moderation action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin reviews error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while moderating review.', [], 500);
}
