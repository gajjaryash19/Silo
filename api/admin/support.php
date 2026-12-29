<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/DeviceWarrantyModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('support.manage');
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Tickets + messages
        $tRows = $db->query('
            SELECT t.*, u.full_name AS customer_name, u.email AS customer_email
            FROM support_tickets t
            INNER JOIN users u ON u.id = t.user_id
            ORDER BY t.updated_at DESC, t.ticket_id DESC
        ')->fetchAll();
        $byTicket = [];
        if ($tRows) {
            $ids = array_map(fn($t) => (int)$t['ticket_id'], $tRows);
            $ph = implode(',', array_fill(0, count($ids), '?'));
            $mStmt = $db->prepare("
                SELECT m.*, u.full_name AS sender_name
                FROM ticket_messages m
                INNER JOIN users u ON u.id = m.sender_user_id
                WHERE m.ticket_id IN ({$ph})
                ORDER BY m.created_at ASC, m.message_id ASC
            ");
            $mStmt->execute($ids);
            foreach ($mStmt->fetchAll() as $m) {
                $byTicket[(int)$m['ticket_id']][] = [
                    'message_id' => (int)$m['message_id'],
                    'sender_name' => $m['sender_name'],
                    'is_staff_reply' => (bool)$m['is_staff_reply'],
                    'body' => $m['body'],
                    'created_at' => $m['created_at'],
                ];
            }
        }
        $tickets = array_map(fn($t) => [
            'ticket_id' => (int)$t['ticket_id'],
            'user_id' => (int)$t['user_id'],
            'customer_name' => $t['customer_name'],
            'customer_email' => $t['customer_email'],
            'order_id' => $t['order_id'] !== null ? (int)$t['order_id'] : null,
            'device_id' => $t['device_id'] !== null ? (int)$t['device_id'] : null,
            'category' => $t['category'],
            'subject' => $t['subject'],
            'priority' => $t['priority'],
            'status' => $t['status'],
            'updated_at' => $t['updated_at'],
            'messages' => $byTicket[(int)$t['ticket_id']] ?? [],
        ], $tRows);

        // Registered devices + warranties
        $dRows = $db->query('
            SELECT d.*, u.full_name AS owner_name, u.email AS owner_email,
                   w.warranty_provider, w.warranty_type, w.warranty_start_date,
                   w.warranty_expiry_date, w.coverage_summary, w.support_url, w.status AS warranty_raw_status
            FROM device_information d
            LEFT JOIN users u ON u.id = d.owner_user_id
            LEFT JOIN warranty_records w ON w.device_id = d.device_id
            ORDER BY d.created_at DESC
        ')->fetchAll();
        $devices = array_map(function ($d) {
            $ws = DeviceWarrantyModel::computeWarrantyStatus($d['warranty_expiry_date'] ?? null, (string)($d['warranty_raw_status'] ?? 'pending'));
            return [
                'device_id' => (int)$d['device_id'],
                'identifier_type' => $d['identifier_type'],
                'identifier_value' => $d['identifier_value'],
                'order_id' => $d['order_id'] !== null ? (int)$d['order_id'] : null,
                'owner_user_id' => $d['owner_user_id'] !== null ? (int)$d['owner_user_id'] : null,
                'owner_name' => $d['owner_name'] ?? '',
                'owner_email' => $d['owner_email'] ?? '',
                'brand_name' => $d['brand_name'],
                'model_name' => $d['model_name'],
                'model_number' => $d['model_number'] ?? '',
                'condition' => $d['condition'],
                'purchase_date' => $d['purchase_date'],
                'warranty_provider' => $d['warranty_provider'] ?? '',
                'warranty_type' => $d['warranty_type'] ?? 'Manufacturer',
                'warranty_start_date' => $d['warranty_start_date'],
                'warranty_expiry_date' => $d['warranty_expiry_date'],
                'warranty_status' => $ws['status'],
                'coverage_summary' => $d['coverage_summary'] ?? '',
                'support_url' => $d['support_url'] ?? '',
            ];
        }, $dRows);

        // Recent lookup logs
        $checks = array_map(fn($c) => [
            'check_id' => (int)$c['check_id'],
            'identifier_type' => $c['identifier_type'],
            'identifier_value' => $c['identifier_value'],
            'luhn_valid' => $c['luhn_valid'] === null ? null : (bool)$c['luhn_valid'],
            'tac_code' => $c['tac_code'] ?? '',
            'lookup_source' => $c['lookup_source'],
            'matched_device_id' => $c['matched_device_id'] !== null ? (int)$c['matched_device_id'] : null,
            'actor_name' => $c['full_name'] ?? 'Guest',
            'checked_at' => $c['checked_at'],
        ], $db->query('
            SELECT dc.*, u.full_name
            FROM device_checks dc
            LEFT JOIN users u ON u.id = dc.user_id
            ORDER BY dc.checked_at DESC
            LIMIT 80
        ')->fetchAll());

        $openTickets = count(array_filter($tickets, fn($t) => in_array($t['status'], ['Open', 'In Progress'], true)));
        jsonResponse(true, 'Support & warranty data loaded.', [
            'tickets' => $tickets,
            'devices' => $devices,
            'checks' => $checks,
            'summary' => [
                'open_tickets' => $openTickets,
                'registered_devices' => count($devices),
                'total_checks' => count($checks),
            ],
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'reply_ticket') {
        $ticketId = (int)($data['ticket_id'] ?? 0);
        $body = sanitizeText((string)($data['body'] ?? ''));
        $nextStatus = trim((string)($data['status'] ?? 'In Progress'));
        if ($ticketId <= 0 || $body === '') {
            jsonResponse(false, 'Ticket ID and reply text are required.', [], 400);
        }
        if (!in_array($nextStatus, ['Open', 'In Progress', 'Resolved', 'Closed'], true)) {
            $nextStatus = 'In Progress';
        }
        $db->beginTransaction();
        $db->prepare('INSERT INTO ticket_messages (ticket_id, sender_user_id, is_staff_reply, body) VALUES (:tid, :uid, TRUE, :body)')
            ->execute(['tid' => $ticketId, 'uid' => $actorId, 'body' => $body]);
        $db->prepare('UPDATE support_tickets SET status = :st, updated_at = CURRENT_TIMESTAMP WHERE ticket_id = :tid')
            ->execute(['st' => $nextStatus, 'tid' => $ticketId]);
        $tOwner = $db->prepare('SELECT user_id, subject FROM support_tickets WHERE ticket_id = :tid');
        $tOwner->execute(['tid' => $ticketId]);
        $tRow = $tOwner->fetch();
        $db->commit();
        if ($tRow) {
            createNotification(
                (int)$tRow['user_id'],
                'support',
                "New reply on ticket #{$ticketId}",
                "Support replied to \"{$tRow['subject']}\" (status: {$nextStatus}).",
                '/profile?tab=warranty'
            );
        }
        logActivity($actorId, 'support_ticket.replied', 'support_ticket', $ticketId, ['status' => $nextStatus]);
        jsonResponse(true, 'Reply posted.');
    }

    if ($action === 'update_ticket_status') {
        $ticketId = (int)($data['ticket_id'] ?? 0);
        $status = trim((string)($data['status'] ?? ''));
        if ($ticketId <= 0 || !in_array($status, ['Open', 'In Progress', 'Resolved', 'Closed'], true)) {
            jsonResponse(false, 'Valid ticket ID and status required.', [], 400);
        }
        $db->prepare('UPDATE support_tickets SET status = :st, updated_at = CURRENT_TIMESTAMP WHERE ticket_id = :tid')
            ->execute(['st' => $status, 'tid' => $ticketId]);
        logActivity($actorId, 'support_ticket.status_updated', 'support_ticket', $ticketId, ['status' => $status]);
        jsonResponse(true, "Ticket marked as {$status}.");
    }

    if ($action === 'register_device') {
        $type = ($data['identifier_type'] ?? 'imei') === 'serial' ? 'serial' : 'imei';
        $identifier = DeviceWarrantyModel::normalizeIdentifier((string)($data['identifier_value'] ?? ''), $type);
        $brand = sanitizeText((string)($data['brand_name'] ?? ''));
        $modelName = sanitizeText((string)($data['model_name'] ?? ''));
        $modelNumber = sanitizeText((string)($data['model_number'] ?? ''));
        $condition = in_array($data['condition'] ?? 'New', ['New', 'Refurbished', 'Open-Box'], true) ? $data['condition'] : 'New';
        $orderId = !empty($data['order_id']) ? (int)$data['order_id'] : null;
        $ownerEmail = strtolower(trim((string)($data['owner_email'] ?? '')));
        $purchaseDate = !empty($data['purchase_date']) ? trim((string)$data['purchase_date']) : null;
        $wProvider = sanitizeText((string)($data['warranty_provider'] ?? ($brand . ' Official Warranty')));
        $wType = in_array($data['warranty_type'] ?? 'Manufacturer', ['Manufacturer', 'Extended', 'Seller'], true) ? $data['warranty_type'] : 'Manufacturer';
        $wStart = !empty($data['warranty_start_date']) ? trim((string)$data['warranty_start_date']) : null;
        $wExpiry = !empty($data['warranty_expiry_date']) ? trim((string)$data['warranty_expiry_date']) : null;
        $coverage = sanitizeText((string)($data['coverage_summary'] ?? '1-year standard manufacturer hardware warranty.'));
        $supportUrl = sanitizeText((string)($data['support_url'] ?? ''));

        if ($type === 'imei' && !DeviceWarrantyModel::validateImeiLuhn($identifier)) {
            jsonResponse(false, 'Enter a valid 15-digit Luhn-verified IMEI.', [], 400);
        }
        if ($type === 'serial' && strlen($identifier) < 6) {
            jsonResponse(false, 'Serial number must be at least 6 characters.', [], 400);
        }
        if ($brand === '' || $modelName === '') {
            jsonResponse(false, 'Brand and model name are required.', [], 400);
        }

        $ownerId = null;
        if ($ownerEmail !== '') {
            $uStmt = $db->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(:em)');
            $uStmt->execute(['em' => $ownerEmail]);
            $ownerId = $uStmt->fetchColumn() ?: null;
            if ($ownerId !== null) $ownerId = (int)$ownerId;
        }

        $db->beginTransaction();
        $ins = $db->prepare('
            INSERT INTO device_information (
                identifier_type, identifier_value, order_id, owner_user_id,
                brand_name, model_name, model_number, manufacturer, condition, purchase_date, created_by
            ) VALUES (
                :type, :val, :oid, :owner, :brand, :model, NULLIF(:mnum, \'\'), :mfr, :cond, :pdate, :actor
            )
            ON CONFLICT (identifier_value) DO UPDATE SET
                brand_name = EXCLUDED.brand_name,
                model_name = EXCLUDED.model_name,
                model_number = EXCLUDED.model_number,
                condition = EXCLUDED.condition,
                order_id = EXCLUDED.order_id,
                owner_user_id = COALESCE(EXCLUDED.owner_user_id, device_information.owner_user_id),
                purchase_date = EXCLUDED.purchase_date
            RETURNING device_id
        ');
        $ins->execute([
            'type' => $type,
            'val' => $identifier,
            'oid' => $orderId,
            'owner' => $ownerId,
            'brand' => $brand,
            'model' => $modelName,
            'mnum' => $modelNumber,
            'mfr' => $brand,
            'cond' => $condition,
            'pdate' => $purchaseDate,
            'actor' => $actorId,
        ]);
        $deviceId = (int)$ins->fetchColumn();

        $wStatus = $wExpiry ? (strtotime($wExpiry) < time() ? 'expired' : 'active') : 'pending';
        $db->prepare('
            INSERT INTO warranty_records (
                device_id, warranty_provider, warranty_type, warranty_start_date,
                warranty_expiry_date, coverage_summary, support_url, status
            ) VALUES (
                :did, :prov, :wtype, :wstart, :wexp, :cov, NULLIF(:surl, \'\'), :st
            )
            ON CONFLICT (device_id) DO UPDATE SET
                warranty_provider = EXCLUDED.warranty_provider,
                warranty_type = EXCLUDED.warranty_type,
                warranty_start_date = EXCLUDED.warranty_start_date,
                warranty_expiry_date = EXCLUDED.warranty_expiry_date,
                coverage_summary = EXCLUDED.coverage_summary,
                support_url = EXCLUDED.support_url,
                status = EXCLUDED.status
        ')->execute([
            'did' => $deviceId,
            'prov' => $wProvider,
            'wtype' => $wType,
            'wstart' => $wStart,
            'wexp' => $wExpiry,
            'cov' => $coverage,
            'surl' => $supportUrl,
            'st' => $wStatus,
        ]);
        $db->commit();

        logActivity($actorId, 'device.registered', 'device', $deviceId, ['identifier' => $identifier, 'type' => $type]);
        jsonResponse(true, 'Device & warranty record saved.', ['device_id' => $deviceId], 201);
    }

    if ($action === 'delete_device') {
        $deviceId = (int)($data['device_id'] ?? 0);
        if ($deviceId <= 0) jsonResponse(false, 'Invalid device ID.', [], 400);
        $db->prepare('DELETE FROM device_information WHERE device_id = :id')->execute(['id' => $deviceId]);
        logActivity($actorId, 'device.deleted', 'device', $deviceId);
        jsonResponse(true, 'Device record deleted.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) $db->rollBack();
    error_log('Admin support error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while managing support & warranty.', [], 500);
}
