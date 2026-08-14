<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/models/ReviewModel.php';
AuthMiddleware::requireAdmin(true);
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST') {
    AuthMiddleware::checkCSRF();
    $reviewId = isset($_POST['review_id']) ? (int)$_POST['review_id'] : 0;
    $action = isset($_POST['action']) ? trim($_POST['action']) : '';
    if ($reviewId <= 0 || empty($action)) {
        jsonResponse(false, 'Review ID and action are required.', [], 400);
    }
    try {
        $reviewModel = new ReviewModel();
        if ($action === 'approve') {
            $reviewModel->updateStatus($reviewId, 'approved');
            jsonResponse(true, 'Review approved successfully.');
        } elseif ($action === 'reject') {
            $reviewModel->updateStatus($reviewId, 'rejected');
            jsonResponse(true, 'Review rejected successfully.');
        } elseif ($action === 'delete') {
            $reviewModel->delete($reviewId);
            jsonResponse(true, 'Review deleted successfully.');
        } else {
            jsonResponse(false, 'Invalid moderation action.', [], 400);
        }
    } catch (PDOException $e) {
        error_log("Review moderation DB error: " . $e->getMessage());
        jsonResponse(false, 'Database transaction failed.', [], 500);
    }
} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
