<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';

// Check authorization
AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    AuthMiddleware::checkCSRF();
    
    $action = isset($_POST['action']) ? trim($_POST['action']) : '';
    $categoryName = isset($_POST['category_name']) ? sanitizeInput($_POST['category_name']) : '';
    $description = isset($_POST['description']) ? sanitizeInput($_POST['description']) : '';
    
    if (empty($categoryName)) {
        jsonResponse(false, 'Category name is required.', [], 400);
    }
    
    if ($action === 'add') {
        try {
            $checkStmt = $db->prepare("SELECT category_id FROM categories WHERE category_name = :category_name");
            $checkStmt->execute(['category_name' => $categoryName]);
            if ($checkStmt->fetch()) {
                jsonResponse(false, 'A category with this name already exists.', [], 400);
            }
            
            $stmt = $db->prepare("INSERT INTO categories (category_name, description) VALUES (:category_name, :description)");
            $stmt->execute([
                'category_name' => $categoryName,
                'description' => $description
            ]);
            
            jsonResponse(true, 'Category created successfully!');
        } catch (PDOException $e) {
            error_log("Add category DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } elseif ($action === 'edit') {
        $categoryId = isset($_POST['category_id']) ? (int)$_POST['category_id'] : 0;
        if ($categoryId <= 0) {
            jsonResponse(false, 'Invalid category reference.', [], 400);
        }
        
        try {
            $checkStmt = $db->prepare("SELECT category_id FROM categories WHERE category_name = :category_name AND category_id != :category_id");
            $checkStmt->execute(['category_name' => $categoryName, 'category_id' => $categoryId]);
            if ($checkStmt->fetch()) {
                jsonResponse(false, 'Another category with this name already exists.', [], 400);
            }
            
            $stmt = $db->prepare("UPDATE categories SET category_name = :category_name, description = :description WHERE category_id = :category_id");
            $stmt->execute([
                'category_name' => $categoryName,
                'description' => $description,
                'category_id' => $categoryId
            ]);
            
            jsonResponse(true, 'Category updated successfully!');
        } catch (PDOException $e) {
            error_log("Edit category DB error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed.', [], 500);
        }
    } else {
        jsonResponse(false, 'Invalid command action parameters.', [], 400);
    }
} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
