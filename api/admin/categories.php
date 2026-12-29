<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/CategoryModel.php';

AuthMiddleware::requireMethod(['GET', 'POST', 'DELETE']);
AuthMiddleware::requireAdmin();

$model = new CategoryModel();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $cat = $model->findById((int)$_GET['id']);
            if (!$cat) {
                jsonResponse(false, 'Category not found.', [], 404);
            }
            jsonResponse(true, 'Category retrieved.', ['category' => $cat]);
        }
        jsonResponse(true, 'Categories retrieved.', ['categories' => $model->getAll()]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = $_SERVER['REQUEST_METHOD'] === 'DELETE' ? 'delete' : trim((string)($data['action'] ?? ''));

    if ($action === 'add') {
        $name = sanitizeText((string)($data['category_name'] ?? ''));
        $desc = sanitizeText((string)($data['description'] ?? ''));
        if ($name === '') {
            jsonResponse(false, 'Category name is required.', [], 400);
        }
        $check = $db->prepare('SELECT 1 FROM categories WHERE LOWER(category_name) = LOWER(:name)');
        $check->execute(['name' => $name]);
        if ($check->fetchColumn()) {
            jsonResponse(false, 'A category with this name already exists.', [], 400);
        }
        $id = $model->create($name, $desc);
        jsonResponse(true, 'Category created successfully!', ['category_id' => $id], 201);
    }

    if ($action === 'edit') {
        $id = (int)($data['category_id'] ?? 0);
        $name = sanitizeText((string)($data['category_name'] ?? ''));
        $desc = sanitizeText((string)($data['description'] ?? ''));
        if ($id <= 0 || $name === '') {
            jsonResponse(false, 'Category ID and name are required.', [], 400);
        }
        $check = $db->prepare('SELECT 1 FROM categories WHERE LOWER(category_name) = LOWER(:name) AND category_id != :id');
        $check->execute(['name' => $name, 'id' => $id]);
        if ($check->fetchColumn()) {
            jsonResponse(false, 'Another category with this name already exists.', [], 400);
        }
        $model->update($id, $name, $desc);
        jsonResponse(true, 'Category updated successfully!');
    }

    if ($action === 'delete') {
        $id = (int)($data['category_id'] ?? $_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(false, 'Invalid category ID.', [], 400);
        }
        $model->delete($id);
        jsonResponse(true, 'Category deleted successfully.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin categories error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while managing categories.', [], 500);
}
