<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/ReturnModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $filters = ['user_id' => $userId];
        if (!empty($_GET['order_id'])) {
            $filters['order_id'] = (int)$_GET['order_id'];
        }
        jsonResponse(true, 'Returns loaded.', ['returns' => (new ReturnModel())->getAll($filters)]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'submit_return') {
        $orderId = (int)($data['order_id'] ?? 0);
        $orderItemId = isset($data['order_item_id']) && $data['order_item_id'] !== '' && $data['order_item_id'] !== null
            ? (int)$data['order_item_id']
            : null;
        $reason = trim((string)($data['reason'] ?? ''));
        $comments = sanitizeText((string)($data['comments'] ?? ''));

        $validReasons = [
            'Defective / Damaged Item',
            'Wrong Item Received',
            'Item Not as Described',
            'Performance or Technical Issue',
            'Changed Mind / No Longer Needed',
            'Other',
        ];
        if ($orderId <= 0 || !in_array($reason, $validReasons, true)) {
            jsonResponse(false, 'Valid order ID and return reason are required.', [], 400);
        }

        $orderStmt = $db->prepare('SELECT status FROM orders WHERE order_id = :oid AND user_id = :uid');
        $orderStmt->execute(['oid' => $orderId, 'uid' => $userId]);
        $order = $orderStmt->fetch();
        if (!$order) {
            jsonResponse(false, 'Order not found.', [], 404);
        }
        if (strtolower($order['status']) !== 'delivered') {
            jsonResponse(false, 'Only delivered orders are eligible for return requests.', [], 400);
        }

        $check = $db->prepare("
            SELECT return_id FROM return_requests
            WHERE order_id = :oid AND user_id = :uid AND status IN ('Requested', 'Approved', 'Processing')
        ");
        $check->execute(['oid' => $orderId, 'uid' => $userId]);
        if ($check->fetch()) {
            jsonResponse(false, 'A return request for this order is already in progress.', [], 400);
        }

        $ins = $db->prepare("
            INSERT INTO return_requests (order_id, user_id, order_item_id, reason, comments, status)
            VALUES (:oid, :uid, :oiid, :reason, :comments, 'Requested')
            RETURNING return_id
        ");
        $ins->execute([
            'oid' => $orderId,
            'uid' => $userId,
            'oiid' => $orderItemId,
            'reason' => $reason,
            'comments' => $comments,
        ]);
        jsonResponse(true, 'Return request submitted! We will review it shortly.', [
            'return_id' => (int)$ins->fetchColumn(),
            'status' => 'Requested',
        ]);
    }

    if ($action === 'cancel_return') {
        $returnId = (int)($data['return_id'] ?? 0);
        if ($returnId <= 0) {
            jsonResponse(false, 'Invalid return ID.', [], 400);
        }
        $stmt = $db->prepare('SELECT status FROM return_requests WHERE return_id = :id AND user_id = :uid');
        $stmt->execute(['id' => $returnId, 'uid' => $userId]);
        $req = $stmt->fetch();
        if (!$req) {
            jsonResponse(false, 'Return request not found.', [], 404);
        }
        if ($req['status'] !== 'Requested') {
            jsonResponse(false, 'Only return requests in "Requested" status can be cancelled.', [], 400);
        }
        $db->prepare("UPDATE return_requests SET status = 'Cancelled' WHERE return_id = :id")->execute(['id' => $returnId]);
        jsonResponse(true, 'Return request cancelled.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Returns API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to process return request.', [], 500);
}
