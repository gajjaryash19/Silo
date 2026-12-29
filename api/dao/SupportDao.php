<?php
declare(strict_types=1);

class SupportDao extends BaseDao
{
    public function getUserTicketsWithMessages(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM support_tickets WHERE user_id = :uid ORDER BY updated_at DESC, ticket_id DESC');
        $stmt->execute(['uid' => $userId]);
        $tickets = $stmt->fetchAll();
        if (!$tickets) {
            return [];
        }
        $byTicket = $this->fetchMessagesByTicketIds(array_map(fn($t) => (int)$t['ticket_id'], $tickets));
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

    public function getAllTicketsWithMessages(): array
    {
        $tRows = $this->db->query('
            SELECT t.*, u.full_name AS customer_name, u.email AS customer_email
            FROM support_tickets t
            INNER JOIN users u ON u.id = t.user_id
            ORDER BY t.updated_at DESC, t.ticket_id DESC
        ')->fetchAll();
        if (!$tRows) {
            return [];
        }
        $byTicket = $this->fetchMessagesByTicketIds(array_map(fn($t) => (int)$t['ticket_id'], $tRows));
        return array_map(fn($t) => [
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
    }

    private function fetchMessagesByTicketIds(array $ids): array
    {
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $mStmt = $this->db->prepare("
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
        return $byTicket;
    }

    public function createTicket(int $userId, ?int $orderId, ?int $deviceId, string $category, string $subject): int
    {
        $stmt = $this->db->prepare("
            INSERT INTO support_tickets (user_id, order_id, device_id, category, subject, priority, status)
            VALUES (:uid, :oid, :did, :cat, :subj, 'normal', 'Open')
            RETURNING ticket_id
        ");
        $stmt->execute([
            'uid' => $userId,
            'oid' => $orderId,
            'did' => $deviceId,
            'cat' => $category,
            'subj' => $subject,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function addMessage(int $ticketId, int $senderId, bool $isStaff, string $body): void
    {
        $stmt = $this->db->prepare('
            INSERT INTO ticket_messages (ticket_id, sender_user_id, is_staff_reply, body)
            VALUES (:tid, :uid, :staff, :body)
        ');
        $stmt->bindValue('tid', $ticketId, PDO::PARAM_INT);
        $stmt->bindValue('uid', $senderId, PDO::PARAM_INT);
        $stmt->bindValue('staff', $isStaff, PDO::PARAM_BOOL);
        $stmt->bindValue('body', $body);
        $stmt->execute();
    }

    public function userOwnsTicket(int $ticketId, int $userId): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM support_tickets WHERE ticket_id = :tid AND user_id = :uid');
        $stmt->execute(['tid' => $ticketId, 'uid' => $userId]);
        return (bool)$stmt->fetchColumn();
    }

    public function reopenIfResolved(int $ticketId): void
    {
        $this->db->prepare("UPDATE support_tickets SET status = 'Open', updated_at = CURRENT_TIMESTAMP WHERE ticket_id = :tid AND status = 'Resolved'")
            ->execute(['tid' => $ticketId]);
    }

    public function updateStatus(int $ticketId, string $status): void
    {
        $this->db->prepare('UPDATE support_tickets SET status = :st, updated_at = CURRENT_TIMESTAMP WHERE ticket_id = :tid')
            ->execute(['st' => $status, 'tid' => $ticketId]);
    }

    public function findOwnerAndSubject(int $ticketId): array|false
    {
        $stmt = $this->db->prepare('SELECT user_id, subject FROM support_tickets WHERE ticket_id = :tid');
        $stmt->execute(['tid' => $ticketId]);
        return $stmt->fetch();
    }

    public function createContactMessage(string $name, string $email, string $subject, string $message): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO contact_messages (name, email, subject, message)
            VALUES (:name, :email, :subject, :message)
            RETURNING message_id
        ');
        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'subject' => $subject,
            'message' => $message,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function countContactMessages(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM contact_messages')->fetchColumn();
    }
}
