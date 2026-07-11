<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Auth Guard
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$productId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($productId > 0) {
    $db = getDatabaseConnection();
    try {
        $db->beginTransaction();
        
        // Find all color image files to unlink
        $imgStmt = $db->prepare("SELECT image_url FROM product_color_images WHERE product_id = :product_id");
        $imgStmt->execute(['product_id' => $productId]);
        $images = $imgStmt->fetchAll(PDO::FETCH_COLUMN);
        
        foreach ($images as $img) {
            $filePath = dirname(__DIR__, 2) . '/assets/media/products/' . $img;
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }
        
        $stmt = $db->prepare("DELETE FROM products WHERE product_id = :product_id");
        $stmt->execute(['product_id' => $productId]);
        
        $db->commit();
    } catch (PDOException $e) {
        $db->rollBack();
        error_log("Delete product DB error: " . $e->getMessage());
    }
}

header("Location: index.php");
exit;
