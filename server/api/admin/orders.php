<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/utils.php';

// Guard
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

    // Validate status values
    $validStatuses = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if (!in_array($status, $validStatuses)) {
        jsonResponse(false, 'Invalid order status selected.', [], 400);
    }

    try {
        $db->beginTransaction();

        // 1. Fetch order details to know the current payment method, total, etc.
        $stmt = $db->prepare("SELECT * FROM orders WHERE order_id = :order_id");
        $stmt->execute(['order_id' => $orderId]);
        $order = $stmt->fetch();

        if (!$order) {
            $db->rollBack();
            jsonResponse(false, 'Order not found.', [], 404);
        }

        // 2. Update order status
        $updateStmt = $db->prepare("UPDATE orders SET status = :status WHERE order_id = :order_id");
        $updateStmt->execute([
            'status' => $status,
            'order_id' => $orderId
        ]);

        // 3. Update payment status if needed
        // If order is Delivered, set payment status to Completed.
        // If order is Cancelled or Rejected, and it was COD, set payment status to Cancelled.
        // If order is Cancelled or Rejected, and it was prepaid (card/upi), set payment status to Refunded.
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
