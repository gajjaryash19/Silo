<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Auth Guard
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$reviewId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($reviewId > 0) {
    $db = getDatabaseConnection();
    try {
        $stmt = $db->prepare("UPDATE reviews SET status = 'approved' WHERE review_id = :review_id");
        $stmt->execute(['review_id' => $reviewId]);
    } catch (PDOException $e) {
        error_log("Approve review redirect error: " . $e->getMessage());
    }
}

header("Location: index.php");
exit;
