<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/OrderModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('orders.manage');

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
    $action = trim((string)($data['action'] ?? 'update_status'));
    $orderId = (int)($data['order_id'] ?? 0);

    if ($action === 'save_shipment') {
        $carrier = sanitizeText((string)($data['carrier_name'] ?? 'Blue Dart Express')) ?: 'Blue Dart Express';
        $trackingNo = sanitizeText((string)($data['tracking_number'] ?? ''));
        $trackingUrl = sanitizeText((string)($data['tracking_url'] ?? ''));
        $eta = !empty($data['estimated_delivery']) ? trim((string)$data['estimated_delivery']) : null;
        $shipStatus = sanitizeText((string)($data['shipment_status'] ?? 'In Transit')) ?: 'In Transit';
        if ($orderId <= 0) {
            jsonResponse(false, 'Valid order ID is required.', [], 400);
        }
        $oStmt = $db->prepare('SELECT user_id FROM orders WHERE order_id = :id');
        $oStmt->execute(['id' => $orderId]);
        $ownerUid = $oStmt->fetchColumn();
        if (!$ownerUid) {
            jsonResponse(false, 'Order not found.', [], 404);
        }
        $db->prepare('
            INSERT INTO shipments (order_id, carrier_name, tracking_number, tracking_url, estimated_delivery, shipment_status, shipped_at)
            VALUES (:oid, :carrier, NULLIF(:tnum, \'\'), NULLIF(:turl, \'\'), :eta, :sst, CURRENT_TIMESTAMP)
            ON CONFLICT (order_id) DO UPDATE SET
                carrier_name = EXCLUDED.carrier_name,
                tracking_number = EXCLUDED.tracking_number,
                tracking_url = EXCLUDED.tracking_url,
                estimated_delivery = EXCLUDED.estimated_delivery,
                shipment_status = EXCLUDED.shipment_status,
                shipped_at = COALESCE(shipments.shipped_at, CURRENT_TIMESTAMP),
                delivered_at = CASE WHEN EXCLUDED.shipment_status = \'Delivered\' THEN CURRENT_TIMESTAMP ELSE shipments.delivered_at END
        ')->execute([
            'oid' => $orderId,
            'carrier' => $carrier,
            'tnum' => $trackingNo,
            'turl' => $trackingUrl,
            'eta' => $eta,
            'sst' => $shipStatus,
        ]);
        $db->prepare('INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (:oid, :st, :note, :actor)')
            ->execute([
                'oid' => $orderId,
                'st' => $shipStatus,
                'note' => trim("Carrier: {$carrier}" . ($trackingNo ? " · Tracking: {$trackingNo}" : '')),
                'actor' => $actorId,
            ]);
        createNotification(
            (int)$ownerUid,
            'order',
            "Shipment updated — Order #{$orderId}",
            $trackingNo ? "Shipped via {$carrier} (Tracking: {$trackingNo})." : "Shipment status: {$shipStatus}.",
            "/track-order?order_id={$orderId}"
        );
        logActivity($actorId, 'shipment.updated', 'order', $orderId, ['carrier' => $carrier, 'tracking' => $trackingNo]);
        jsonResponse(true, 'Shipment tracking saved.');
    }

    $status = trim((string)($data['status'] ?? ''));

    $validStatuses = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];
    if ($orderId <= 0 || !in_array($status, $validStatuses, true)) {
        jsonResponse(false, 'Valid order ID and status are required.', [], 400);
    }

    $db->beginTransaction();
    $stmt = $db->prepare('SELECT user_id, status, payment_method FROM orders WHERE order_id = :id FOR UPDATE');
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
    $db->prepare('INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (:oid, :st, :note, :actor)')
        ->execute([
            'oid' => $orderId,
            'st' => $status,
            'note' => sanitizeText((string)($data['note'] ?? "Status changed to {$status}.")),
            'actor' => $actorId,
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
    createNotification(
        (int)$order['user_id'],
        'order',
        "Order #{$orderId} is now {$status}",
        "Your order status was updated to {$status}.",
        "/track-order?order_id={$orderId}"
    );
    logActivity($actorId, 'order.status_updated', 'order', $orderId, ['status' => $status]);
    jsonResponse(true, "Order status updated to '{$status}'.", ['status' => $status]);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Admin orders error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while updating order.', [], 500);
}
