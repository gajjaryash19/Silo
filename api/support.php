<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/DeviceWarrantyModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

function loadUserTicketsWithMessages(PDO $db, int $userId): array
{
    $stmt = $db->prepare('SELECT * FROM support_tickets WHERE user_id = :uid ORDER BY updated_at DESC, ticket_id DESC');
    $stmt->execute(['uid' => $userId]);
    $tickets = $stmt->fetchAll();
    if (!$tickets) return [];

    $ids = array_map(fn($t) => (int)$t['ticket_id'], $tickets);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $mStmt = $db->prepare("
        SELECT m.*, u.full_name AS sender_name
        FROM ticket_messages m
        INNER JOIN users u ON u.id = m.sender_user_id
        WHERE m.ticket_id IN ({$placeholders})
        ORDER BY m.created_at ASC, m.message_id ASC
    ");
    $mStmt->execute($ids);
    $byTicket = [];
    foreach ($mStmt->fetchAll() as $m) {
        $byTicket[(int)$m['ticket_id']][] = [
            'message_id' => (int)$m['message_id'],
            'sender_name' => $m['sender_name'],
            'is_staff_reply' => (bool)$m['is_staff_reply'],
            'body' => $m['body'],
            'created_at' => $m['created_at'],
        ];
    }

    return array_map(fn($t) => [
        'ticket_id' => (int)$t['ticket_id'],
        'order_id' => $t['order_id'] !== null ? (int)$t['order_id'] : null,
        'device_id' => $t['device_id'] !== null ? (int)$t['device_id'] : null,
        'category' => $t['category'],
        'subject' => $t['subject'],
        'priority' => $t['priority'],
        'status' => $t['status'],
        'created_at' => $t['created_at'],
        'updated_at' => $t['updated_at'],
        'messages' => $byTicket[(int)$t['ticket_id']] ?? [],
    ], $tickets);
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $devices = (new DeviceWarrantyModel($db))->getUserDevices($userId);
        $tickets = loadUserTicketsWithMessages($db, $userId);
        jsonResponse(true, 'Support and warranty records loaded.', [
            'devices' => $devices,
            'tickets' => $tickets,
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'create_ticket') {
        $category = trim((string)($data['category'] ?? 'warranty'));
        $subject = sanitizeText((string)($data['subject'] ?? ''));
        $body = sanitizeText((string)($data['body'] ?? ''));
        $orderId = !empty($data['order_id']) ? (int)$data['order_id'] : null;
        $deviceId = !empty($data['device_id']) ? (int)$data['device_id'] : null;

        if (!in_array($category, ['warranty', 'order', 'return', 'product', 'gst', 'other'], true)) {
            $category = 'other';
        }
        if ($subject === '' || $body === '') {
            jsonResponse(false, 'Subject and message are required.', [], 400);
        }

        $db->beginTransaction();
        $stmt = $db->prepare('
            INSERT INTO support_tickets (user_id, order_id, device_id, category, subject, priority, status)
            VALUES (:uid, :oid, :did, :cat, :subj, \'normal\', \'Open\')
            RETURNING ticket_id
        ');
        $stmt->execute([
            'uid' => $userId,
            'oid' => $orderId,
            'did' => $deviceId,
            'cat' => $category,
            'subj' => $subject,
        ]);
        $ticketId = (int)$stmt->fetchColumn();

        $db->prepare('
            INSERT INTO ticket_messages (ticket_id, sender_user_id, is_staff_reply, body)
            VALUES (:tid, :uid, FALSE, :body)
        ')->execute(['tid' => $ticketId, 'uid' => $userId, 'body' => $body]);
        $db->commit();

        jsonResponse(true, 'Support ticket created.', ['ticket_id' => $ticketId], 201);
    }

    if ($action === 'reply') {
        $ticketId = (int)($data['ticket_id'] ?? 0);
        $body = sanitizeText((string)($data['body'] ?? ''));
        if ($ticketId <= 0 || $body === '') {
            jsonResponse(false, 'Ticket ID and reply message are required.', [], 400);
        }
        $chk = $db->prepare('SELECT ticket_id FROM support_tickets WHERE ticket_id = :tid AND user_id = :uid');
        $chk->execute(['tid' => $ticketId, 'uid' => $userId]);
        if (!$chk->fetchColumn()) {
            jsonResponse(false, 'Ticket not found.', [], 404);
        }
        $db->beginTransaction();
        $db->prepare('INSERT INTO ticket_messages (ticket_id, sender_user_id, is_staff_reply, body) VALUES (:tid, :uid, FALSE, :body)')
            ->execute(['tid' => $ticketId, 'uid' => $userId, 'body' => $body]);
        $db->prepare("UPDATE support_tickets SET status = 'Open', updated_at = CURRENT_TIMESTAMP WHERE ticket_id = :tid AND status = 'Resolved'")
            ->execute(['tid' => $ticketId]);
        $db->commit();
        jsonResponse(true, 'Reply sent.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) $db->rollBack();
    error_log('Support API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to process support request.', [], 500);
}
