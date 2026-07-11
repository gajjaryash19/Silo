<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';

// Restrict to admins
AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    AuthMiddleware::checkCSRF();
    
    $action = isset($_POST['action']) ? trim($_POST['action']) : '';
    $brandName = isset($_POST['brand_name']) ? sanitizeInput($_POST['brand_name']) : '';
    
    if (empty($brandName)) {
        jsonResponse(false, 'Brand name is required.', [], 400);
    }
    
    // File upload handler
    $logoUrl = null;
    if (isset($_FILES['brand_logo']) && $_FILES['brand_logo']['error'] === UPLOAD_ERR_OK) {
        $fileTmpPath = $_FILES['brand_logo']['tmp_name'];
        $fileName = $_FILES['brand_logo']['name'];
        $fileSize = $_FILES['brand_logo']['size'];
        $fileType = $_FILES['brand_logo']['type'];
        
        $fileNameCmps = explode(".", $fileName);
        $fileExtension = strtolower(end($fileNameCmps));
        
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        $allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
        
        if (!in_array($fileExtension, $allowedExtensions) || !in_array($fileType, $allowedMimeTypes)) {
            jsonResponse(false, 'Invalid file type. Allowed formats: JPG, JPEG, PNG, WEBP.', [], 400);
        }
        
        if ($fileSize > 5 * 1024 * 1024) {
            jsonResponse(false, 'File size exceeds limit of 5MB.', [], 400);
        }
        
        // Sanitize name and generate unique destination path
        $cleanBrandName = preg_replace('/[^a-zA-Z0-9]/', '', $brandName);
        $newFileName = $cleanBrandName . '_' . time() . '.' . $fileExtension;
        
        $uploadFileDir = dirname(__DIR__, 3) . '/client/assets/media/logo/';
        if (!file_exists($uploadFileDir)) {
            mkdir($uploadFileDir, 0777, true);
        }
        
        $destPath = $uploadFileDir . $newFileName;
        if (move_uploaded_file($fileTmpPath, $destPath)) {
            $logoUrl = $newFileName;
        } else {
            jsonResponse(false, 'Failed to save logo upload. Check server write permissions.', [], 500);
        }
    }
    
    if ($action === 'add') {
        try {
            $checkStmt = $db->prepare("SELECT brand_id FROM brands WHERE brand_name = :brand_name");
            $checkStmt->execute(['brand_name' => $brandName]);
            if ($checkStmt->fetch()) {
                jsonResponse(false, 'A brand with this name already exists.', [], 400);
            }
            
            $stmt = $db->prepare("INSERT INTO brands (brand_name, brand_logo_url) VALUES (:brand_name, :brand_logo_url)");
            $stmt->execute([
                'brand_name' => $brandName,
                'brand_logo_url' => $logoUrl
            ]);
            
            jsonResponse(true, 'Brand created successfully!', ['brand_id' => $db->lastInsertId()]);
        } catch (PDOException $e) {
            error_log("Add brand DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } elseif ($action === 'edit') {
        $brandId = isset($_POST['brand_id']) ? (int)$_POST['brand_id'] : 0;
        if ($brandId <= 0) {
            jsonResponse(false, 'Invalid brand reference.', [], 400);
        }
        
        try {
            $checkStmt = $db->prepare("SELECT brand_id FROM brands WHERE brand_name = :brand_name AND brand_id != :brand_id");
            $checkStmt->execute(['brand_name' => $brandName, 'brand_id' => $brandId]);
            if ($checkStmt->fetch()) {
                jsonResponse(false, 'Another brand with this name already exists.', [], 400);
            }
            
            if ($logoUrl !== null) {
                // Remove old logo if it exists
                $oldStmt = $db->prepare("SELECT brand_logo_url FROM brands WHERE brand_id = :brand_id");
                $oldStmt->execute(['brand_id' => $brandId]);
                $oldLogo = $oldStmt->fetchColumn();
                if ($oldLogo) {
                    $oldFilePath = dirname(__DIR__, 3) . '/client/assets/media/logo/' . $oldLogo;
                    if (file_exists($oldFilePath)) {
                        unlink($oldFilePath);
                    }
                }
                
                $stmt = $db->prepare("UPDATE brands SET brand_name = :brand_name, brand_logo_url = :brand_logo_url WHERE brand_id = :brand_id");
                $stmt->execute([
                    'brand_name' => $brandName,
                    'brand_logo_url' => $logoUrl,
                    'brand_id' => $brandId
                ]);
            } else {
                $stmt = $db->prepare("UPDATE brands SET brand_name = :brand_name WHERE brand_id = :brand_id");
                $stmt->execute([
                    'brand_name' => $brandName,
                    'brand_id' => $brandId
                ]);
            }
            
            jsonResponse(true, 'Brand updated successfully!');
        } catch (PDOException $e) {
            error_log("Edit brand DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } else {
        jsonResponse(false, 'Invalid command action parameters.', [], 400);
    }
} elseif ($method === 'DELETE' || (isset($_GET['action']) && $_GET['action'] === 'delete')) {
    // If DELETE request or dynamic GET routing delete trigger
    if ($method !== 'DELETE') {
        AuthMiddleware::checkCSRF();
    }
    
    $brandId = isset($_REQUEST['brand_id']) ? (int)$_REQUEST['brand_id'] : 0;
    if ($brandId <= 0) {
         jsonResponse(false, 'Invalid brand reference.', [], 400);
    }
    
    try {
        // Delete brand logo file
        $logoStmt = $db->prepare("SELECT brand_logo_url FROM brands WHERE brand_id = :brand_id");
        $logoStmt->execute(['brand_id' => $brandId]);
        $logo = $logoStmt->fetchColumn();
        if ($logo) {
            $filePath = dirname(__DIR__, 3) . '/client/assets/media/logo/' . $logo;
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }
        
        $stmt = $db->prepare("DELETE FROM brands WHERE brand_id = :brand_id");
        $stmt->execute(['brand_id' => $brandId]);
        
        jsonResponse(true, 'Brand deleted successfully.');
    } catch (PDOException $e) {
        error_log("Delete brand DB error: " . $e->getMessage());
        jsonResponse(false, 'Database transaction failed.', [], 500);
    }
} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
