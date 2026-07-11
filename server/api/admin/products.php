<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';

// Auth Guard
AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    AuthMiddleware::checkCSRF();
    
    $action = isset($_POST['action']) ? trim($_POST['action']) : '';
    
    if ($action === 'add') {
        $productName = isset($_POST['product_name']) ? sanitizeInput($_POST['product_name']) : '';
        $description = isset($_POST['description']) ? sanitizeInput($_POST['description']) : '';
        $brandId = isset($_POST['brand_id']) ? (int)$_POST['brand_id'] : null;
        $categoryId = isset($_POST['category_id']) ? (int)$_POST['category_id'] : null;
        $status = isset($_POST['status']) ? sanitizeInput($_POST['status']) : '';
        
        if (empty($productName)) {
            jsonResponse(false, 'Product name is required.', [], 400);
        }
        
        // Build JSON specifications
        $specs = [];
        if (isset($_POST['spec_keys']) && isset($_POST['spec_values'])) {
            $keys = $_POST['spec_keys'];
            $vals = $_POST['spec_values'];
            for ($i = 0; $i < count($keys); $i++) {
                $key = trim($keys[$i]);
                $val = trim($vals[$i]);
                if ($key !== '' && $val !== '') {
                    $specs[$key] = $val;
                }
            }
        }
        $specsJson = json_encode($specs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        
        try {
            $db->beginTransaction();
            
            $stmt = $db->prepare("
                INSERT INTO products (product_name, description, brand_id, category_id, status, specifications) 
                VALUES (:product_name, :description, :brand_id, :category_id, :status, :specifications)
            ");
            $stmt->execute([
                'product_name' => $productName,
                'description' => $description,
                'brand_id' => $brandId,
                'category_id' => $categoryId,
                'status' => $status,
                'specifications' => $specsJson
            ]);
            $productId = $db->lastInsertId();
            
            // If starting variant is provided
            $color = isset($_POST['color']) ? sanitizeInput($_POST['color']) : '';
            $storage = isset($_POST['storage_gb']) ? (int)$_POST['storage_gb'] : 0;
            $ram = isset($_POST['ram_gb']) ? (int)$_POST['ram_gb'] : 0;
            $price = isset($_POST['price']) ? (float)$_POST['price'] : 0.0;
            $stock = isset($_POST['stock_quantity']) ? (int)$_POST['stock_quantity'] : 0;
            
            if (!empty($color) && $price > 0) {
                // Add Variant
                $varStmt = $db->prepare("
                    INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, price, stock_quantity) 
                    VALUES (:product_id, :color, :storage_gb, :ram_gb, :price, :stock_quantity)
                ");
                $varStmt->execute([
                    'product_id' => $productId,
                    'color' => $color,
                    'storage_gb' => $storage,
                    'ram_gb' => $ram,
                    'price' => $price,
                    'stock_quantity' => $stock
                ]);
                
                // Add Color Images (If uploaded)
                if (isset($_FILES['variant_images']) && is_array($_FILES['variant_images']['name'])) {
                    // Fetch brand name to structure subdirectories
                    $brandStmt = $db->prepare("SELECT brand_name FROM brands WHERE brand_id = :brand_id");
                    $brandStmt->execute(['brand_id' => $brandId]);
                    $brandName = $brandStmt->fetchColumn() ?: 'Generic';
                    
                    $files = $_FILES['variant_images'];
                    $fileCount = count($files['name']);
                    
                    for ($i = 0; $i < $fileCount; $i++) {
                        if ($files['error'][$i] === UPLOAD_ERR_OK) {
                            $fileTmpPath = $files['tmp_name'][$i];
                            $fileName = $files['name'][$i];
                            
                            $fileNameCmps = explode(".", $fileName);
                            $fileExtension = strtolower(end($fileNameCmps));
                            
                            $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
                            if (in_array($fileExtension, $allowedExtensions)) {
                                $cleanBrandFolder = preg_replace('/[^a-zA-Z0-9]/', '', $brandName);
                                $cleanProductName = preg_replace('/[^a-zA-Z0-9]/', '', $productName);
                                $cleanColor = preg_replace('/[^a-zA-Z0-9]/', '', $color);
                                
                                $newFileName = $cleanProductName . '_' . $cleanColor . '_' . $i . '_' . time() . '.' . $fileExtension;
                                
                                $uploadFileDir = dirname(__DIR__, 3) . '/client/assets/media/products/' . $cleanBrandFolder . '/';
                                if (!file_exists($uploadFileDir)) {
                                    mkdir($uploadFileDir, 0777, true);
                                }
                                
                                $destPath = $uploadFileDir . $newFileName;
                                if (move_uploaded_file($fileTmpPath, $destPath)) {
                                    $dbImgUrl = $cleanBrandFolder . '/' . $newFileName;
                                    
                                    // Set first image as thumbnail
                                    $isThumbnail = ($i === 0) ? 1 : 0;
                                    
                                    $imgStmt = $db->prepare("
                                        INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail) 
                                        VALUES (:product_id, :color, :image_url, :is_thumbnail)
                                    ");
                                    $imgStmt->execute([
                                        'product_id' => $productId,
                                        'color' => $color,
                                        'image_url' => $dbImgUrl,
                                        'is_thumbnail' => $isThumbnail
                                    ]);
                                }
                            }
                        }
                    }
                }
            }
            
            $db->commit();
            jsonResponse(true, 'Product created successfully!', ['product_id' => $productId]);
        } catch (PDOException $e) {
            $db->rollBack();
            error_log("Add product DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } elseif ($action === 'edit') {
        $productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;
        $productName = isset($_POST['product_name']) ? sanitizeInput($_POST['product_name']) : '';
        $description = isset($_POST['description']) ? sanitizeInput($_POST['description']) : '';
        $brandId = isset($_POST['brand_id']) ? (int)$_POST['brand_id'] : null;
        $categoryId = isset($_POST['category_id']) ? (int)$_POST['category_id'] : null;
        $status = isset($_POST['status']) ? sanitizeInput($_POST['status']) : '';
        
        if ($productId <= 0 || empty($productName)) {
            jsonResponse(false, 'Product ID and name are required.', [], 400);
        }
        
        // Build JSON specifications
        $specs = [];
        if (isset($_POST['spec_keys']) && isset($_POST['spec_values'])) {
            $keys = $_POST['spec_keys'];
            $vals = $_POST['spec_values'];
            for ($i = 0; $i < count($keys); $i++) {
                $key = trim($keys[$i]);
                $val = trim($vals[$i]);
                if ($key !== '' && $val !== '') {
                    $specs[$key] = $val;
                }
            }
        }
        $specsJson = json_encode($specs, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        
        try {
            $stmt = $db->prepare("
                UPDATE products 
                SET product_name = :product_name, description = :description, brand_id = :brand_id, 
                    category_id = :category_id, status = :status, specifications = :specifications 
                WHERE product_id = :product_id
            ");
            $stmt->execute([
                'product_name' => $productName,
                'description' => $description,
                'brand_id' => $brandId,
                'category_id' => $categoryId,
                'status' => $status,
                'specifications' => $specsJson,
                'product_id' => $productId
            ]);
            
            jsonResponse(true, 'Product updated successfully!');
        } catch (PDOException $e) {
            error_log("Edit product DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } elseif ($action === 'add_variant') {
        $productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;
        $color = isset($_POST['color']) ? sanitizeInput($_POST['color']) : '';
        $storage = isset($_POST['storage_gb']) ? (int)$_POST['storage_gb'] : 0;
        $ram = isset($_POST['ram_gb']) ? (int)$_POST['ram_gb'] : 0;
        $price = isset($_POST['price']) ? (float)$_POST['price'] : 0.0;
        $stock = isset($_POST['stock_quantity']) ? (int)$_POST['stock_quantity'] : 0;
        
        if ($productId <= 0 || empty($color) || $price <= 0) {
            jsonResponse(false, 'Product ID, variant color, and price are required.', [], 400);
        }
        
        try {
            $db->beginTransaction();
            
            $stmt = $db->prepare("
                INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, price, stock_quantity) 
                VALUES (:product_id, :color, :storage_gb, :ram_gb, :price, :stock_quantity)
            ");
            $stmt->execute([
                'product_id' => $productId,
                'color' => $color,
                'storage_gb' => $storage,
                'ram_gb' => $ram,
                'price' => $price,
                'stock_quantity' => $stock
            ]);
            
            // Check if user uploaded variant images
            if (isset($_FILES['variant_images']) && is_array($_FILES['variant_images']['name'])) {
                // Get product and brand name
                $infoStmt = $db->prepare("
                    SELECT p.product_name, b.brand_name 
                    FROM products p 
                    LEFT JOIN brands b ON p.brand_id = b.brand_id 
                    WHERE p.product_id = :product_id
                ");
                $infoStmt->execute(['product_id' => $productId]);
                $info = $infoStmt->fetch();
                $productName = $info['product_name'] ?? 'Product';
                $brandName = $info['brand_name'] ?? 'Generic';
                
                $files = $_FILES['variant_images'];
                $fileCount = count($files['name']);
                
                for ($i = 0; $i < $fileCount; $i++) {
                    if ($files['error'][$i] === UPLOAD_ERR_OK) {
                        $fileTmpPath = $files['tmp_name'][$i];
                        $fileName = $files['name'][$i];
                        
                        $fileNameCmps = explode(".", $fileName);
                        $fileExtension = strtolower(end($fileNameCmps));
                        
                        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
                        if (in_array($fileExtension, $allowedExtensions)) {
                            $cleanBrandFolder = preg_replace('/[^a-zA-Z0-9]/', '', $brandName);
                            $cleanProductName = preg_replace('/[^a-zA-Z0-9]/', '', $productName);
                            $cleanColor = preg_replace('/[^a-zA-Z0-9]/', '', $color);
                            
                            $newFileName = $cleanProductName . '_' . $cleanColor . '_' . $i . '_' . time() . '.' . $fileExtension;
                            
                            $uploadFileDir = dirname(__DIR__, 3) . '/client/assets/media/products/' . $cleanBrandFolder . '/';
                            if (!file_exists($uploadFileDir)) {
                                mkdir($uploadFileDir, 0777, true);
                            }
                            
                            $destPath = $uploadFileDir . $newFileName;
                            if (move_uploaded_file($fileTmpPath, $destPath)) {
                                $dbImgUrl = $cleanBrandFolder . '/' . $newFileName;
                                
                                // Check if thumbnail already exists for this color/product
                                $checkThumb = $db->prepare("SELECT image_id FROM product_color_images WHERE product_id = :product_id AND color = :color AND is_thumbnail = 1");
                                $checkThumb->execute(['product_id' => $productId, 'color' => $color]);
                                $hasThumbnail = $checkThumb->fetch();
                                
                                $isThumbnail = (!$hasThumbnail && $i === 0) ? 1 : 0;
                                
                                $imgStmt = $db->prepare("
                                    INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail) 
                                    VALUES (:product_id, :color, :image_url, :is_thumbnail)
                                ");
                                $imgStmt->execute([
                                    'product_id' => $productId,
                                    'color' => $color,
                                    'image_url' => $dbImgUrl,
                                    'is_thumbnail' => $isThumbnail
                                ]);
                            }
                        }
                    }
                }
            }
            
            $db->commit();
            jsonResponse(true, 'Variant added successfully!');
        } catch (PDOException $e) {
            $db->rollBack();
            error_log("Add product variant DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } elseif ($action === 'edit_variant') {
        $variantId = isset($_POST['variant_id']) ? (int)$_POST['variant_id'] : 0;
        $productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;
        $color = isset($_POST['color']) ? sanitizeInput($_POST['color']) : '';
        $storage = isset($_POST['storage_gb']) ? (int)$_POST['storage_gb'] : 0;
        $ram = isset($_POST['ram_gb']) ? (int)$_POST['ram_gb'] : 0;
        $price = isset($_POST['price']) ? (float)$_POST['price'] : 0.0;
        $stock = isset($_POST['stock_quantity']) ? (int)$_POST['stock_quantity'] : 0;
        
        if ($variantId <= 0 || $productId <= 0 || empty($color) || $price <= 0) {
            jsonResponse(false, 'Variant ID, Product ID, color, and price are required.', [], 400);
        }
        
        try {
            $db->beginTransaction();
            
            // Get old color name to check for renaming
            $oldColorStmt = $db->prepare("SELECT color FROM product_variants WHERE variant_id = :variant_id");
            $oldColorStmt->execute(['variant_id' => $variantId]);
            $oldColor = $oldColorStmt->fetchColumn();
            
            if ($oldColor && $oldColor !== $color) {
                // Rename color in product_color_images
                $renameStmt = $db->prepare("
                    UPDATE product_color_images 
                    SET color = :new_color 
                    WHERE product_id = :product_id AND color = :old_color
                ");
                $renameStmt->execute([
                    'new_color' => $color,
                    'product_id' => $productId,
                    'old_color' => $oldColor
                ]);
            }
            
            // Update variant details
            $stmt = $db->prepare("
                UPDATE product_variants 
                SET color = :color, storage_gb = :storage_gb, ram_gb = :ram_gb, price = :price, stock_quantity = :stock_quantity 
                WHERE variant_id = :variant_id
            ");
            $stmt->execute([
                'color' => $color,
                'storage_gb' => $storage,
                'ram_gb' => $ram,
                'price' => $price,
                'stock_quantity' => $stock,
                'variant_id' => $variantId
            ]);
            
            // Add variant images if uploaded
            if (isset($_FILES['variant_images']) && is_array($_FILES['variant_images']['name'])) {
                // Get product and brand name
                $infoStmt = $db->prepare("
                    SELECT p.product_name, b.brand_name 
                    FROM products p 
                    LEFT JOIN brands b ON p.brand_id = b.brand_id 
                    WHERE p.product_id = :product_id
                ");
                $infoStmt->execute(['product_id' => $productId]);
                $info = $infoStmt->fetch();
                $productName = $info['product_name'] ?? 'Product';
                $brandName = $info['brand_name'] ?? 'Generic';
                
                $files = $_FILES['variant_images'];
                $fileCount = count($files['name']);
                
                for ($i = 0; $i < $fileCount; $i++) {
                    if ($files['error'][$i] === UPLOAD_ERR_OK) {
                        $fileTmpPath = $files['tmp_name'][$i];
                        $fileName = $files['name'][$i];
                        
                        $fileNameCmps = explode(".", $fileName);
                        $fileExtension = strtolower(end($fileNameCmps));
                        
                        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
                        if (in_array($fileExtension, $allowedExtensions)) {
                            $cleanBrandFolder = preg_replace('/[^a-zA-Z0-9]/', '', $brandName);
                            $cleanProductName = preg_replace('/[^a-zA-Z0-9]/', '', $productName);
                            $cleanColor = preg_replace('/[^a-zA-Z0-9]/', '', $color);
                            
                            $newFileName = $cleanProductName . '_' . $cleanColor . '_' . $i . '_' . time() . '.' . $fileExtension;
                            
                            $uploadFileDir = dirname(__DIR__, 3) . '/client/assets/media/products/' . $cleanBrandFolder . '/';
                            if (!file_exists($uploadFileDir)) {
                                mkdir($uploadFileDir, 0777, true);
                            }
                            
                            $destPath = $uploadFileDir . $newFileName;
                            if (move_uploaded_file($fileTmpPath, $destPath)) {
                                $dbImgUrl = $cleanBrandFolder . '/' . $newFileName;
                                
                                // Check if thumbnail already exists
                                $checkThumb = $db->prepare("SELECT image_id FROM product_color_images WHERE product_id = :product_id AND color = :color AND is_thumbnail = 1");
                                $checkThumb->execute(['product_id' => $productId, 'color' => $color]);
                                $hasThumbnail = $checkThumb->fetch();
                                
                                $isThumbnail = !$hasThumbnail ? 1 : 0;
                                
                                $imgStmt = $db->prepare("
                                    INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail) 
                                    VALUES (:product_id, :color, :image_url, :is_thumbnail)
                                ");
                                $imgStmt->execute([
                                    'product_id' => $productId,
                                    'color' => $color,
                                    'image_url' => $dbImgUrl,
                                    'is_thumbnail' => $isThumbnail
                                ]);
                            }
                        }
                    }
                }
            }
            
            $db->commit();
            jsonResponse(true, 'Variant updated successfully!');
        } catch (PDOException $e) {
            $db->rollBack();
            error_log("Edit variant DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } else {
        jsonResponse(false, 'Invalid action parameter value.', [], 400);
    }
} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
