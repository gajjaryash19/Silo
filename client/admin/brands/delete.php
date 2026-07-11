<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Check authorization
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$brandId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($brandId > 0) {
    $db = getDatabaseConnection();
    try {
        // Find logo image file to unlink
        $logoStmt = $db->prepare("SELECT brand_logo_url FROM brands WHERE brand_id = :brand_id");
        $logoStmt->execute(['brand_id' => $brandId]);
        $logo = $logoStmt->fetchColumn();
        if ($logo) {
            $filePath = dirname(__DIR__, 2) . '/assets/media/logo/' . $logo;
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }
        
        $stmt = $db->prepare("DELETE FROM brands WHERE brand_id = :brand_id");
        $stmt->execute(['brand_id' => $brandId]);
    } catch (PDOException $e) {
        error_log("Delete brand redirect error: " . $e->getMessage());
    }
}

header("Location: index.php");
exit;
