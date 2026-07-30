<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/utils.php';

AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    AuthMiddleware::checkCSRF();

    $orderId = isset($_POST['order_id']) ? (int) $_POST['order_id'] : 0;
    $status = isset($_POST['status']) ? trim($_POST['status']) : '';

    if ($orderId <= 0 || empty($status)) {
        jsonResponse(false, 'Order ID and status are required.', [], 400);
    }

    $validStatuses = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if (!in_array($status, $validStatuses)) {
        jsonResponse(false, 'Invalid order status selected.', [], 400);
    }

    try {
        $db->beginTransaction();

        $stmt = $db->prepare("SELECT * FROM orders WHERE order_id = :order_id");
        $stmt->execute(['order_id' => $orderId]);
        $order = $stmt->fetch();

        if (!$order) {
            $db->rollBack();
            jsonResponse(false, 'Order not found.', [], 404);
        }

        $retCheck = $db->prepare("SELECT status FROM return_requests WHERE order_id = :order_id AND status IN ('Requested', 'Approved', 'Processing', 'Completed')");
        $retCheck->execute(['order_id' => $orderId]);
        $activeReturn = $retCheck->fetch();

        $currentStatusClean = strtolower($order['status']);
        if ($activeReturn || in_array($currentStatusClean, ['returned', 'return processing', 'cancelled'])) {
            $db->rollBack();
            jsonResponse(false, 'Order status changes are locked because a return request exists or the order has been returned/cancelled.', [], 400);
        }

        $updateStmt = $db->prepare("UPDATE orders SET status = :status WHERE order_id = :order_id");
        $updateStmt->execute([
            'status' => $status,
            'order_id' => $orderId
        ]);

        if ($status === 'Delivered') {
            $upPay = $db->prepare("UPDATE payments SET payment_status = 'Completed' WHERE order_id = :order_id");
            $upPay->execute(['order_id' => $orderId]);
        } elseif ($status === 'Cancelled' || $status === 'Rejected') {
            if ($order['payment_method'] === 'cod') {
                $upPay = $db->prepare("UPDATE payments SET payment_status = 'Cancelled' WHERE order_id = :order_id");
                $upPay->execute(['order_id' => $orderId]);
            } else {
                $upPay = $db->prepare("UPDATE payments SET payment_status = 'Refunded' WHERE order_id = :order_id");
                $upPay->execute(['order_id' => $orderId]);
            }
        }

        $db->commit();

        jsonResponse(true, "Order status updated to '{$status}' successfully.", ['status' => $status]);
    } catch (PDOException $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        error_log("Order update DB error: " . $e->getMessage());
        jsonResponse(false, 'Database transaction failed.', [], 500);
    }
} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}