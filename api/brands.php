<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/BrandModel.php';

AuthMiddleware::requireMethod('GET');
try {
    jsonResponse(true, 'Brands retrieved.', ['brands' => (new BrandModel())->getAll()]);
} catch (PDOException $e) {
    error_log('Brands API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load brands.', [], 500);
}
