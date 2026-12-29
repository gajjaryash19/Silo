<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/ReturnModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
AuthMiddleware::requirePermission('returns.manage');

$db = getDatabaseConnection();
$model = new ReturnModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $returnId = (int)$_GET['id'];
            $stmt = $db->prepare('
                SELECT r.*, u.full_name AS user_name, u.email AS user_email, u.phone_number AS user_phone,
                       o.order_date, o.total_amount, o.status AS order_status, o.payment_method
                FROM return_requests r
                JOIN users u ON r.user_id = u.id
                JOIN orders o ON r.order_id = o.order_id
                WHERE r.return_id = :id
            ');
            $stmt->execute(['id' => $returnId]);
            $ret = $stmt->fetch();
            if (!$ret) {
                jsonResponse(false, 'Return request not found.', [], 404);
            }
            $itemsStmt = $db->prepare('
                SELECT oi.*, pv.color, pv.storage_gb, pv.ram_gb, p.product_name
                FROM order_items oi
                JOIN product_variants pv ON oi.variant_id = pv.variant_id
                JOIN products p ON pv.product_id = p.product_id
                WHERE oi.order_id = :oid
            ');
            $itemsStmt->execute(['oid' => (int)$ret['order_id']]);
            $ret['order_items'] = $itemsStmt->fetchAll();
            $ret['return_id'] = (int)$ret['return_id'];
            $ret['order_id'] = (int)$ret['order_id'];
            $ret['total_amount'] = (float)$ret['total_amount'];
            jsonResponse(true, 'Return details loaded.', ['return' => $ret]);
        }

        $returns = $model->getAll([
            'status' => trim((string)($_GET['status'] ?? '')),
            'search' => trim((string)($_GET['search'] ?? '')),
        ]);
        jsonResponse(true, 'Returns loaded.', ['returns' => $returns]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $returnId = (int)($data['return_id'] ?? 0);
    $status = trim((string)($data['status'] ?? ''));
    $adminNotes = sanitizeText((string)($data['admin_notes'] ?? ''));

    $validStatuses = ['Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];
    if ($returnId <= 0 || !in_array($status, $validStatuses, true)) {
        jsonResponse(false, 'Valid return ID and status are required.', [], 400);
    }

    $db->beginTransaction();
    $stmt = $db->prepare('SELECT * FROM return_requests WHERE return_id = :id FOR UPDATE');
    $stmt->execute(['id' => $returnId]);
    $req = $stmt->fetch();
    if (!$req) {
        $db->rollBack();
        jsonResponse(false, 'Return request not found.', [], 404);
    }
    if (in_array($req['status'], ['Completed', 'Rejected', 'Cancelled'], true)) {
        $db->rollBack();
        jsonResponse(false, "Return request is already {$req['status']} and locked.", [], 400);
    }

    $db->prepare('UPDATE return_requests SET status = :status, admin_notes = :notes WHERE return_id = :id')->execute([
        'status' => $status,
        'notes' => $adminNotes,
        'id' => $returnId,
    ]);

    if ($status === 'Completed') {
        $db->prepare("UPDATE orders SET status = 'Returned' WHERE order_id = :oid")->execute(['oid' => (int)$req['order_id']]);
        $db->prepare("UPDATE payments SET payment_status = 'Refunded' WHERE order_id = :oid")->execute(['oid' => (int)$req['order_id']]);
    } elseif ($status === 'Approved' || $status === 'Processing') {
        $db->prepare("UPDATE orders SET status = 'Return Processing' WHERE order_id = :oid")->execute(['oid' => (int)$req['order_id']]);
    }

    $db->commit();
    jsonResponse(true, "Return status updated to '{$status}'.", ['return_id' => $returnId, 'status' => $status]);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Admin returns error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while updating return request.', [], 500);
}
