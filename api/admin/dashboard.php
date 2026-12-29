<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/OrderModel.php';

AuthMiddleware::requireMethod('GET');
$actorId = AuthMiddleware::requirePermission('dashboard.view');
$canManageOrders = AuthMiddleware::hasPermission('orders.manage');

try {
    $db = getDatabaseConnection();
    $stats = [
        'products' => (int)$db->query('SELECT COUNT(*) FROM products')->fetchColumn(),
        'orders' => (int)$db->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'users' => (int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'brands' => (int)$db->query('SELECT COUNT(*) FROM brands')->fetchColumn(),
        'revenue' => $canManageOrders
            ? (float)$db->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled', 'Rejected', 'Returned')")->fetchColumn()
            : null,
        'pending_returns' => (int)$db->query("SELECT COUNT(*) FROM return_requests WHERE status = 'Requested'")->fetchColumn(),
        'pending_reviews' => (int)$db->query("SELECT COUNT(*) FROM reviews WHERE status = 'pending'")->fetchColumn(),
        'low_stock_count' => (int)$db->query('SELECT COUNT(*) FROM product_variants WHERE GREATEST(0, stock_quantity - reserved_quantity) > 0 AND GREATEST(0, stock_quantity - reserved_quantity) <= low_stock_threshold')->fetchColumn(),
        'out_of_stock_count' => (int)$db->query('SELECT COUNT(*) FROM product_variants WHERE GREATEST(0, stock_quantity - reserved_quantity) = 0')->fetchColumn(),
        'reserved_units' => (int)$db->query('SELECT COALESCE(SUM(reserved_quantity), 0) FROM product_variants')->fetchColumn(),
    ];

    $recentOrders = $canManageOrders ? (new OrderModel())->getAll(['limit' => 5]) : [];
    jsonResponse(true, 'Dashboard loaded.', ['stats' => $stats, 'recent_orders' => $recentOrders]);
} catch (PDOException $e) {
    error_log('Admin dashboard error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load dashboard.', [], 500);
}
