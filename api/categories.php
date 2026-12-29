<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/CategoryModel.php';

AuthMiddleware::requireMethod('GET');
try {
    jsonResponse(true, 'Categories retrieved.', ['categories' => (new CategoryModel())->getAll()]);
} catch (PDOException $e) {
    error_log('Categories API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load categories.', [], 500);
}
