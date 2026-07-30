<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/config/database.php';
require_once dirname(__DIR__, 2) . '/helpers/utils.php';

AuthMiddleware::requireAuth(true);
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
}

$db = getDatabaseConnection();
ensureReturnRequestsTableExists($db);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $returnId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    $statusFilter = isset($_GET['status']) ? trim($_GET['status']) : '';

    try {
        if ($returnId > 0) {
            $stmt = $db->prepare("
                SELECT r.*, u.full_name as user_name, u.email as user_email, u.phone_number as user_phone,
                       o.order_date, o.total_amount, o.status as order_status, o.payment_method
                FROM return_requests r
                JOIN users u ON r.user_id = u.id
                JOIN orders o ON r.order_id = o.order_id
                WHERE r.return_id = :return_id
            ");
            $stmt->execute(['return_id' => $returnId]);
            $returnItem = $stmt->fetch();

            if (!$returnItem) {
                jsonResponse(false, 'Return request not found.', [], 404);
            }

            $itemsStmt = $db->prepare("
                SELECT oi.*, pv.color, pv.storage_gb, pv.ram_gb, p.product_name
                FROM order_items oi
                JOIN product_variants pv ON oi.variant_id = pv.variant_id
                JOIN products p ON pv.product_id = p.product_id
                WHERE oi.order_id = :order_id
            ");
            $itemsStmt->execute(['order_id' => $returnItem['order_id']]);
            $returnItem['order_items'] = $itemsStmt->fetchAll();

            jsonResponse(true, 'Return request details retrieved.', ['return' => $returnItem]);
        } else {
            $query = "
                SELECT r.*, u.full_name as user_name, u.email as user_email,
                       o.order_date, o.total_amount, o.status as order_status
                FROM return_requests r
                JOIN users u ON r.user_id = u.id
                JOIN orders o ON r.order_id = o.order_id
            ";

            $params = [];
            if (!empty($statusFilter) && $statusFilter !== 'all') {
                $query .= " WHERE r.status = :status";
                $params['status'] = $statusFilter;
            }

            $query .= " ORDER BY r.created_at DESC";

            $stmt = $db->prepare($query);
            $stmt->execute($params);
            $returns = $stmt->fetchAll();

            jsonResponse(true, 'Return requests retrieved successfully.', ['returns' => $returns]);
        }
    } catch (PDOException $e) {
        error_log("Admin fetch returns error: " . $e->getMessage());
        jsonResponse(false, 'Failed to fetch return requests.', [], 500);
    }

} elseif ($method === 'POST') {
    AuthMiddleware::checkCSRF();

    $returnId = isset($_POST['return_id']) ? (int)$_POST['return_id'] : 0;
    $status = isset($_POST['status']) ? trim($_POST['status']) : '';
    $adminNotes = isset($_POST['admin_notes']) ? trim($_POST['admin_notes']) : '';

    if ($returnId <= 0 || empty($status)) {
        jsonResponse(false, 'Return ID and status are required.', [], 400);
    }

    $validStatuses = ['Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];
    if (!in_array($status, $validStatuses)) {
        jsonResponse(false, 'Invalid return status selected.', [], 400);
    }

    try {
        $db->beginTransaction();

        $stmt = $db->prepare("SELECT * FROM return_requests WHERE return_id = :return_id");
        $stmt->execute(['return_id' => $returnId]);
        $returnReq = $stmt->fetch();

        if (!$returnReq) {
            $db->rollBack();
            jsonResponse(false, 'Return request not found.', [], 404);
        }

        if (in_array($returnReq['status'], ['Completed', 'Rejected', 'Cancelled'])) {
            $db->rollBack();
            jsonResponse(false, "This return request is already {$returnReq['status']} and cannot be modified further.", [], 400);
        }

        $updateStmt = $db->prepare("
            UPDATE return_requests 
            SET status = :status, admin_notes = :admin_notes 
            WHERE return_id = :return_id
        ");
        $updateStmt->execute([
            'status' => $status,
            'admin_notes' => $adminNotes,
            'return_id' => $returnId
        ]);

        if ($status === 'Completed') {
            $orderUpdate = $db->prepare("UPDATE orders SET status = 'Returned' WHERE order_id = :order_id");
            $orderUpdate->execute(['order_id' => $returnReq['order_id']]);

            $payUpdate = $db->prepare("UPDATE payments SET payment_status = 'Refunded' WHERE order_id = :order_id");
            $payUpdate->execute(['order_id' => $returnReq['order_id']]);
        } elseif ($status === 'Approved' || $status === 'Processing') {
            $orderUpdate = $db->prepare("UPDATE orders SET status = 'Return Processing' WHERE order_id = :order_id");
            $orderUpdate->execute(['order_id' => $returnReq['order_id']]);
        }

        $db->commit();

        jsonResponse(true, "Return status updated to '{$status}' successfully.", [
            'return_id' => $returnId,
            'status' => $status
        ]);

    } catch (PDOException $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        error_log("Admin return update DB error: " . $e->getMessage());
        jsonResponse(false, 'Database transaction failed during return update.', [], 500);
    }

} else {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}