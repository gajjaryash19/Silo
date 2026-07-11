<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';

// Guard
AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    AuthMiddleware::checkCSRF();
    
    $reviewId = isset($_POST['review_id']) ? (int)$_POST['review_id'] : 0;
    $action = isset($_POST['action']) ? trim($_POST['action']) : '';
    
    if ($reviewId <= 0 || empty($action)) {
        jsonResponse(false, 'Review ID and action are required.', [], 400);
    }
    
    try {
        if ($action === 'approve') {
            $stmt = $db->prepare("UPDATE reviews SET status = 'approved' WHERE review_id = :review_id");
            $stmt->execute(['review_id' => $reviewId]);
            jsonResponse(true, 'Review approved successfully.');
        } elseif ($action === 'reject') {
            $stmt = $db->prepare("UPDATE reviews SET status = 'rejected' WHERE review_id = :review_id");
            $stmt->execute(['review_id' => $reviewId]);
            jsonResponse(true, 'Review rejected successfully.');
        } elseif ($action === 'delete') {
            $stmt = $db->prepare("DELETE FROM reviews WHERE review_id = :review_id");
            $stmt->execute(['review_id' => $reviewId]);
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
