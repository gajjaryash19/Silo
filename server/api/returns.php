<?php
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/utils.php';

AuthMiddleware::requireAuth(false);

$userId = $_SESSION['user_id'];
$db = getDatabaseConnection();
ensureReturnRequestsTableExists($db);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    
    $orderId = isset($_GET['order_id']) ? (int)$_GET['order_id'] : 0;
    
    try {
        if ($orderId > 0) {
            $stmt = $db->prepare("
                SELECT r.*, o.order_date, o.total_amount, o.status as order_status
                FROM return_requests r
                JOIN orders o ON r.order_id = o.order_id
                WHERE r.user_id = :user_id AND r.order_id = :order_id
                ORDER BY r.created_at DESC
            ");
            $stmt->execute(['user_id' => $userId, 'order_id' => $orderId]);
            $returns = $stmt->fetchAll();
        } else {
            $stmt = $db->prepare("
                SELECT r.*, o.order_date, o.total_amount, o.status as order_status
                FROM return_requests r
                JOIN orders o ON r.order_id = o.order_id
                WHERE r.user_id = :user_id
                ORDER BY r.created_at DESC
            ");
            $stmt->execute(['user_id' => $userId]);
            $returns = $stmt->fetchAll();
        }

        jsonResponse(true, 'Return requests fetched successfully.', ['returns' => $returns]);
    } catch (PDOException $e) {
        error_log("Fetch returns error: " . $e->getMessage());
        jsonResponse(false, 'Failed to retrieve return requests.', [], 500);
    }

} elseif ($method === 'POST') {
    AuthMiddleware::checkCSRF();

    $action = isset($_POST['action']) ? trim($_POST['action']) : '';

    if ($action === 'submit_return') {
        $orderId = isset($_POST['order_id']) ? (int)$_POST['order_id'] : 0;
        $orderItemId = isset($_POST['order_item_id']) && $_POST['order_item_id'] !== '' ? (int)$_POST['order_item_id'] : null;
        $reason = isset($_POST['reason']) ? trim($_POST['reason']) : '';
        $comments = isset($_POST['comments']) ? trim($_POST['comments']) : '';

        if ($orderId <= 0 || empty($reason)) {
            jsonResponse(false, 'Order ID and return reason are required.', [], 400);
        }

        $validReasons = [
            'Defective / Damaged Item',
            'Wrong Item Received',
            'Item Not as Described',
            'Performance or Technical Issue',
            'Changed Mind / No Longer Needed',
            'Other'
        ];

        if (!in_array($reason, $validReasons)) {
            jsonResponse(false, 'Invalid return reason selected.', [], 400);
        }

        try {
            
            $orderStmt = $db->prepare("SELECT * FROM orders WHERE order_id = :order_id AND user_id = :user_id");
            $orderStmt->execute(['order_id' => $orderId, 'user_id' => $userId]);
            $order = $orderStmt->fetch();

            if (!$order) {
                jsonResponse(false, 'Order not found or does not belong to your account.', [], 404);
            }

            if (strtolower($order['status']) !== 'delivered') {
                jsonResponse(false, 'Only delivered orders are eligible for return requests.', [], 400);
            }

            $checkStmt = $db->prepare("
                SELECT * FROM return_requests 
                WHERE order_id = :order_id AND user_id = :user_id AND status IN ('Requested', 'Approved', 'Processing')
            ");
            $checkStmt->execute(['order_id' => $orderId, 'user_id' => $userId]);
            $existingReturn = $checkStmt->fetch();

            if ($existingReturn) {
                jsonResponse(false, 'A return request for this order is already in progress.', [], 400);
            }

            $insertStmt = $db->prepare("
                INSERT INTO return_requests (order_id, user_id, order_item_id, reason, comments, status)
                VALUES (:order_id, :user_id, :order_item_id, :reason, :comments, 'Requested')
            ");
            $insertStmt->execute([
                'order_id' => $orderId,
                'user_id' => $userId,
                'order_item_id' => $orderItemId,
                'reason' => $reason,
                'comments' => $comments
            ]);

            $returnId = $db->lastInsertId();

            jsonResponse(true, 'Return request submitted successfully! We will review your request shortly.', [
                'return_id' => $returnId,
                'status' => 'Requested'
            ]);

        } catch (PDOException $e) {
            error_log("Submit return error: " . $e->getMessage());
            jsonResponse(false, 'Database transaction failed while submitting return request.', [], 500);
        }

    } elseif ($action === 'cancel_return') {
        $returnId = isset($_POST['return_id']) ? (int)$_POST['return_id'] : 0;

        if ($returnId <= 0) {
            jsonResponse(false, 'Invalid return ID.', [], 400);
        }

        try {
            $stmt = $db->prepare("SELECT * FROM return_requests WHERE return_id = :return_id AND user_id = :user_id");
            $stmt->execute(['return_id' => $returnId, 'user_id' => $userId]);
            $returnReq = $stmt->fetch();

            if (!$returnReq) {
                jsonResponse(false, 'Return request not found.', [], 404);
            }

            if ($returnReq['status'] !== 'Requested') {
                jsonResponse(false, 'Only return requests in "Requested" status can be cancelled.', [], 400);
            }

            $updateStmt = $db->prepare("UPDATE return_requests SET status = 'Cancelled' WHERE return_id = :return_id");
            $updateStmt->execute(['return_id' => $returnId]);

            jsonResponse(true, 'Return request cancelled successfully.');
        } catch (PDOException $e) {
            error_log("Cancel return error: " . $e->getMessage());
            jsonResponse(false, 'Failed to cancel return request.', [], 500);
        }

    } else {
        jsonResponse(false, 'Invalid action specified.', [], 400);
    }

} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}