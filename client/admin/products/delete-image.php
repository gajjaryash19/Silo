<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Auth Guard
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$imageId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$variantId = isset($_GET['variant_id']) ? (int)$_GET['variant_id'] : 0;
$productId = isset($_GET['product_id']) ? (int)$_GET['product_id'] : 0;

if ($imageId > 0) {
    $db = getDatabaseConnection();
    try {
        // Find filename to unlink
        $stmt = $db->prepare("SELECT image_url, is_thumbnail FROM product_color_images WHERE image_id = :image_id");
        $stmt->execute(['image_id' => $imageId]);
        $img = $stmt->fetch();
        
        // Cannot delete thumbnail directly
        if ($img && $img['is_thumbnail'] != 1) {
            $filePath = dirname(__DIR__, 2) . '/assets/media/products/' . $img['image_url'];
            if (file_exists($filePath)) {
                unlink($filePath);
            }
            
            $delStmt = $db->prepare("DELETE FROM product_color_images WHERE image_id = :image_id");
            $delStmt->execute(['image_id' => $imageId]);
        }
    } catch (PDOException $e) {
        error_log("Delete image error: " . $e->getMessage());
    }
}

header("Location: edit-variant.php?id=" . $variantId . "&product_id=" . $productId);
exit;
