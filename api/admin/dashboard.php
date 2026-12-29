<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/OrderModel.php';

AuthMiddleware::requireMethod('GET');
AuthMiddleware::requireAdmin();

try {
    $db = getDatabaseConnection();
    $stats = [
        'products' => (int)$db->query('SELECT COUNT(*) FROM products')->fetchColumn(),
        'orders' => (int)$db->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'users' => (int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'brands' => (int)$db->query('SELECT COUNT(*) FROM brands')->fetchColumn(),
        'revenue' => (float)$db->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled', 'Rejected', 'Returned')")->fetchColumn(),
        'pending_returns' => (int)$db->query("SELECT COUNT(*) FROM return_requests WHERE status = 'Requested'")->fetchColumn(),
        'pending_reviews' => (int)$db->query("SELECT COUNT(*) FROM reviews WHERE status = 'pending'")->fetchColumn(),
    ];

    $recentOrders = (new OrderModel())->getAll(['limit' => 5]);
    jsonResponse(true, 'Dashboard loaded.', ['stats' => $stats, 'recent_orders' => $recentOrders]);
} catch (PDOException $e) {
    error_log('Admin dashboard error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load dashboard.', [], 500);
}
