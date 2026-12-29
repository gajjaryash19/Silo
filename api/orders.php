<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/OrderModel.php';

AuthMiddleware::requireMethod('GET');
$userId = AuthMiddleware::requireAuth();
$isAdmin = !empty($_SESSION['is_admin']);

try {
    $model = new OrderModel();
    if (isset($_GET['id'])) {
        $orderId = (int)$_GET['id'];
        if ($orderId <= 0) {
            jsonResponse(false, 'Invalid order ID.', [], 400);
        }
        $order = $model->findById($orderId);
        if (!$order || ($order['user_id'] !== $userId && !$isAdmin)) {
            jsonResponse(false, 'Order not found or unauthorized.', [], 404);
        }
        jsonResponse(true, 'Order retrieved.', ['order' => $order]);
    }

    $orders = $model->getAll(['user_id' => $userId]);
    jsonResponse(true, 'Orders retrieved.', ['orders' => $orders]);
} catch (PDOException $e) {
    error_log('Orders API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load orders.', [], 500);
}
