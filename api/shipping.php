<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod('GET');
secureSessionStart();
$db = getDatabaseConnection();

try {
    // 1. Pincode serviceability check
    if (isset($_GET['pincode'])) {
        $pin = preg_replace('/\D+/', '', trim((string)$_GET['pincode']));
        if (strlen($pin) !== 6) {
            jsonResponse(false, 'Enter a valid 6-digit Indian PIN code.', [], 400);
        }
        $stmt = $db->prepare('SELECT * FROM pincode_serviceability WHERE pincode = :pin');
        $stmt->execute(['pin' => $pin]);
        $row = $stmt->fetch();
        if ($row) {
            $etaDate = gmdate('Y-m-d', time() + (int)$row['estimated_days'] * 86400);
            jsonResponse(true, 'Pincode serviceable.', [
                'pincode' => $row['pincode'],
                'serviceable' => (bool)$row['is_serviceable'],
                'verified_zone' => true,
                'city' => $row['city'],
                'state_name' => $row['state_name'],
                'cod_available' => (bool)$row['cod_available'],
                'estimated_days' => (int)$row['estimated_days'],
                'estimated_delivery_date' => $etaDate,
            ]);
        }
        jsonResponse(true, 'Estimated delivery window shown for unindexed PIN code (connect a courier API such as Shiprocket for live serviceability).', [
            'pincode' => $pin,
            'serviceable' => true,
            'verified_zone' => false,
            'city' => '',
            'state_name' => '',
            'cod_available' => true,
            'estimated_days' => 5,
            'estimated_delivery_date' => gmdate('Y-m-d', time() + 5 * 86400),
        ]);
    }

    // 2. Order tracking lookup (requires auth owner OR orders.manage OR matching order_id + email)
    if (isset($_GET['order_id'])) {
        $orderId = (int)$_GET['order_id'];
        $email = strtolower(trim((string)($_GET['email'] ?? '')));
        if ($orderId <= 0) {
            jsonResponse(false, 'Enter a valid numeric Order ID.', [], 400);
        }

        $oStmt = $db->prepare('
            SELECT o.order_id, o.user_id, o.order_date, o.total_amount, o.status, o.payment_method,
                   u.email
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id
            WHERE o.order_id = :oid
        ');
        $oStmt->execute(['oid' => $orderId]);
        $order = $oStmt->fetch();
        if (!$order) {
            jsonResponse(false, 'No order found with that ID.', [], 404);
        }

        $sessionUid = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
        $isOwner = $sessionUid !== null && $sessionUid === (int)$order['user_id'];
        $isEmailMatch = $email !== '' && hash_equals(strtolower((string)$order['email']), $email);
        $isStaff = $sessionUid !== null && AuthMiddleware::hasPermission('orders.manage');

        if (!$isOwner && !$isEmailMatch && !$isStaff) {
            jsonResponse(false, 'Enter the email address used for this order (or sign in) to view tracking details.', ['email_required' => true], 403);
        }

        $hStmt = $db->prepare('SELECT status, note, created_at FROM order_status_history WHERE order_id = :oid ORDER BY created_at ASC, history_id ASC');
        $hStmt->execute(['oid' => $orderId]);
        $history = $hStmt->fetchAll();

        $sStmt = $db->prepare('SELECT carrier_name, tracking_number, tracking_url, estimated_delivery, shipment_status, shipped_at, delivered_at FROM shipments WHERE order_id = :oid');
        $sStmt->execute(['oid' => $orderId]);
        $shipment = $sStmt->fetch() ?: null;

        jsonResponse(true, 'Tracking details loaded.', [
            'order' => [
                'order_id' => (int)$order['order_id'],
                'order_date' => $order['order_date'],
                'status' => $order['status'],
                'total_amount' => (float)$order['total_amount'],
                'payment_method' => $order['payment_method'],
            ],
            'shipment' => $shipment,
            'history' => $history,
        ]);
    }

    jsonResponse(false, 'Provide a pincode or order_id query parameter.', [], 400);
} catch (PDOException $e) {
    error_log('Shipping API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to retrieve shipping information.', [], 500);
}
