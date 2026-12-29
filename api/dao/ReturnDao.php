<?php
declare(strict_types=1);

class ReturnDao extends BaseDao
{
    public function getAll(array $filters = []): array
    {
        $sql = '
            SELECT r.*, u.full_name AS user_name, u.email AS user_email,
                   o.order_date, o.total_amount, o.status AS order_status
            FROM return_requests r
            JOIN users u ON r.user_id = u.id
            JOIN orders o ON r.order_id = o.order_id
            WHERE 1=1
        ';
        $params = [];

        if (!empty($filters['user_id'])) {
            $sql .= ' AND r.user_id = :user_id';
            $params['user_id'] = (int)$filters['user_id'];
        }
        if (!empty($filters['order_id'])) {
            $sql .= ' AND r.order_id = :order_id';
            $params['order_id'] = (int)$filters['order_id'];
        }
        if (!empty($filters['status']) && strtolower($filters['status']) !== 'all') {
            $sql .= ' AND r.status = :status';
            $params['status'] = $filters['status'];
        }
        if (!empty($filters['search'])) {
            $sql .= ' AND (u.full_name ILIKE :search1 OR u.email ILIKE :search2 OR r.reason ILIKE :search3 OR r.order_id::text ILIKE :search4)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
            $params['search4'] = $term;
        }

        $sql .= ' ORDER BY r.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return array_map(fn($r) => [
            'return_id' => (int)$r['return_id'],
            'order_id' => (int)$r['order_id'],
            'user_id' => (int)$r['user_id'],
            'order_item_id' => $r['order_item_id'] !== null ? (int)$r['order_item_id'] : null,
            'reason' => $r['reason'],
            'comments' => $r['comments'] ?? '',
            'status' => $r['status'],
            'admin_notes' => $r['admin_notes'] ?? '',
            'user_name' => $r['user_name'],
            'user_email' => $r['user_email'],
            'order_date' => $r['order_date'],
            'total_amount' => (float)$r['total_amount'],
            'order_status' => $r['order_status'],
            'created_at' => $r['created_at'],
            'updated_at' => $r['updated_at'],
        ], $stmt->fetchAll());
    }

    public function findDetail(int $returnId): array|false
    {
        $stmt = $this->db->prepare('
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
            return false;
        }
        $itemsStmt = $this->db->prepare('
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
        return $ret;
    }

    public function findForUpdate(int $returnId): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM return_requests WHERE return_id = :id FOR UPDATE');
        $stmt->execute(['id' => $returnId]);
        return $stmt->fetch();
    }

    public function findForUser(int $returnId, int $userId): array|false
    {
        $stmt = $this->db->prepare('SELECT status FROM return_requests WHERE return_id = :id AND user_id = :uid');
        $stmt->execute(['id' => $returnId, 'uid' => $userId]);
        return $stmt->fetch();
    }

    public function hasActiveForOrder(int $orderId, ?int $userId = null): bool
    {
        if ($userId !== null) {
            $stmt = $this->db->prepare("SELECT 1 FROM return_requests WHERE order_id = :oid AND user_id = :uid AND status IN ('Requested', 'Approved', 'Processing') LIMIT 1");
            $stmt->execute(['oid' => $orderId, 'uid' => $userId]);
        } else {
            $stmt = $this->db->prepare("SELECT 1 FROM return_requests WHERE order_id = :oid AND status IN ('Requested', 'Approved', 'Processing', 'Completed') LIMIT 1");
            $stmt->execute(['oid' => $orderId]);
        }
        return (bool)$stmt->fetchColumn();
    }

    public function create(int $orderId, int $userId, ?int $orderItemId, string $reason, string $comments): int
    {
        $stmt = $this->db->prepare("
            INSERT INTO return_requests (order_id, user_id, order_item_id, reason, comments, status)
            VALUES (:oid, :uid, :oiid, :reason, :comments, 'Requested')
            RETURNING return_id
        ");
        $stmt->execute([
            'oid' => $orderId,
            'uid' => $userId,
            'oiid' => $orderItemId,
            'reason' => $reason,
            'comments' => $comments,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function updateStatus(int $returnId, string $status, ?string $adminNotes = null): void
    {
        if ($adminNotes !== null) {
            $this->db->prepare('UPDATE return_requests SET status = :status, admin_notes = :notes WHERE return_id = :id')
                ->execute(['status' => $status, 'notes' => $adminNotes, 'id' => $returnId]);
            return;
        }
        $this->db->prepare('UPDATE return_requests SET status = :status WHERE return_id = :id')
            ->execute(['status' => $status, 'id' => $returnId]);
    }

    public function countPending(): int
    {
        return (int)$this->db->query("SELECT COUNT(*) FROM return_requests WHERE status = 'Requested'")->fetchColumn();
    }
}
