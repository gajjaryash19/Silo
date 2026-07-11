<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Check authorization
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$categoryId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($categoryId > 0) {
    $db = getDatabaseConnection();
    try {
        $stmt = $db->prepare("DELETE FROM categories WHERE category_id = :category_id");
        $stmt->execute(['category_id' => $categoryId]);
    } catch (PDOException $e) {
        error_log("Delete category redirect error: " . $e->getMessage());
    }
}

header("Location: index.php");
exit;
