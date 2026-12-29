<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/OrderModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
AuthMiddleware::requireAdmin();

$db = getDatabaseConnection();
$model = new OrderModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $order = $model->findById((int)$_GET['id']);
            if (!$order) {
                jsonResponse(false, 'Order not found.', [], 404);
            }
            jsonResponse(true, 'Order loaded.', ['order' => $order]);
        }
        $orders = $model->getAll([
            'search' => trim((string)($_GET['search'] ?? '')),
            'status' => trim((string)($_GET['status'] ?? '')),
        ]);
        jsonResponse(true, 'Orders loaded.', ['orders' => $orders]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $orderId = (int)($data['order_id'] ?? 0);
    $status = trim((string)($data['status'] ?? ''));

    $validStatuses = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if ($orderId <= 0 || !in_array($status, $validStatuses, true)) {
        jsonResponse(false, 'Valid order ID and status are required.', [], 400);
    }

    $db->beginTransaction();
    $stmt = $db->prepare('SELECT status, payment_method FROM orders WHERE order_id = :id FOR UPDATE');
    $stmt->execute(['id' => $orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        $db->rollBack();
        jsonResponse(false, 'Order not found.', [], 404);
    }

    $retCheck = $db->prepare("SELECT status FROM return_requests WHERE order_id = :id AND status IN ('Requested', 'Approved', 'Processing', 'Completed')");
    $retCheck->execute(['id' => $orderId]);
    $activeReturn = $retCheck->fetch();
    $currentClean = strtolower($order['status']);
    if ($activeReturn || in_array($currentClean, ['returned', 'return processing', 'cancelled'], true)) {
        $db->rollBack();
        jsonResponse(false, 'Order status is locked because a return request exists or the order is returned/cancelled.', [], 400);
    }

    $db->prepare('UPDATE orders SET status = :status WHERE order_id = :id')->execute([
        'status' => $status,
        'id' => $orderId,
    ]);

    if ($status === 'Delivered') {
        $db->prepare("UPDATE payments SET payment_status = 'Completed' WHERE order_id = :id")->execute(['id' => $orderId]);
    } elseif ($status === 'Cancelled' || $status === 'Rejected') {
        $payStatus = ($order['payment_method'] === 'cod') ? 'Cancelled' : 'Refunded';
        $db->prepare('UPDATE payments SET payment_status = :ps WHERE order_id = :id')->execute([
            'ps' => $payStatus,
            'id' => $orderId,
        ]);
    }

    $db->commit();
    jsonResponse(true, "Order status updated to '{$status}'.", ['status' => $status]);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Admin orders error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while updating order.', [], 500);
}
