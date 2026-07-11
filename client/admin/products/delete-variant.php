<?php
require_once dirname(__DIR__, 3) . '/server/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 3) . '/server/config/database.php';

// Auth Guard
AuthMiddleware::requireAuth(false);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    header("Location: ../dashboard.php");
    exit;
}

$variantId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$productId = isset($_GET['product_id']) ? (int)$_GET['product_id'] : 0;

if ($variantId > 0 && $productId > 0) {
    $db = getDatabaseConnection();
    try {
        $db->beginTransaction();

        // 1. Get the color of the variant to be deleted
        $colorStmt = $db->prepare("SELECT color FROM product_variants WHERE variant_id = :variant_id AND product_id = :product_id");
        $colorStmt->execute([
            'variant_id' => $variantId,
            'product_id' => $productId
        ]);
        $color = $colorStmt->fetchColumn();

        // 2. Delete the variant
        $stmt = $db->prepare("DELETE FROM product_variants WHERE variant_id = :variant_id AND product_id = :product_id");
        $stmt->execute([
            'variant_id' => $variantId,
            'product_id' => $productId
        ]);

        // 3. If there was a color, check if any other variant uses this color for the same product
        if ($color) {
            $checkStmt = $db->prepare("SELECT COUNT(*) FROM product_variants WHERE product_id = :product_id AND color = :color");
            $checkStmt->execute([
                'product_id' => $productId,
                'color' => $color
            ]);
            $count = (int)$checkStmt->fetchColumn();

            // 4. If no other variant uses this color, delete the associated color images
            if ($count === 0) {
                $imagesStmt = $db->prepare("SELECT image_url FROM product_color_images WHERE product_id = :product_id AND color = :color");
                $imagesStmt->execute([
                    'product_id' => $productId,
                    'color' => $color
                ]);
                $images = $imagesStmt->fetchAll(PDO::FETCH_COLUMN);

                foreach ($images as $imageUrl) {
                    $filePath = dirname(__DIR__, 2) . '/assets/media/products/' . $imageUrl;
                    if (file_exists($filePath)) {
                        unlink($filePath);
                    }
                }

                $delImagesStmt = $db->prepare("DELETE FROM product_color_images WHERE product_id = :product_id AND color = :color");
                $delImagesStmt->execute([
                    'product_id' => $productId,
                    'color' => $color
                ]);
            }
        }

        $db->commit();
    } catch (PDOException $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        error_log("Delete variant DB error: " . $e->getMessage());
    }
}

header("Location: edit.php?id=" . $productId);
exit;
