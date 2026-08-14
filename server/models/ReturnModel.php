<?php
require_once dirname(__DIR__) . '/config/database.php';

class ReturnModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "
            SELECT ret.*, o.user_id, u.full_name, u.email
            FROM returns ret
            JOIN orders o ON ret.order_id = o.order_id
            JOIN users u ON o.user_id = u.id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= " AND (u.full_name LIKE :search OR u.email LIKE :search OR ret.return_id LIKE :search OR ret.order_id LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        if (!empty($filters['status'])) {
            $sql .= " AND ret.status = :status";
            $params['status'] = $filters['status'];
        }

        $sql .= " ORDER BY ret.created_at DESC";

        if (!empty($filters['limit'])) {
            $sql .= " LIMIT " . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM returns WHERE return_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function updateStatus(int $returnId, string $status): bool
    {
        $stmt = $this->db->prepare('UPDATE returns SET status = ? WHERE return_id = ?');
        return $stmt->execute([$status, $returnId]);
    }
}
