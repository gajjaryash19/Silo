<?php
require_once dirname(__DIR__) . '/config/database.php';

class ReturnModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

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
}
