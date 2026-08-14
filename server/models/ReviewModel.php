<?php
require_once dirname(__DIR__) . '/config/database.php';

class ReviewModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "
            SELECT r.*, p.product_name, u.full_name, u.email,
                   (SELECT COUNT(*)
                    FROM orders o
                    JOIN order_items oi ON o.order_id = oi.order_id
                    JOIN product_variants pv ON oi.variant_id = pv.variant_id
                    WHERE o.user_id = r.user_id
                      AND pv.product_id = r.product_id
                      AND o.status IN ('Delivered', 'Completed', 'Approved')
                   ) AS verified_purchase
            FROM reviews r
            JOIN products p ON r.product_id = p.product_id
            JOIN users u ON r.user_id = u.id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= " AND (p.product_name LIKE :search OR u.full_name LIKE :search OR r.comment LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $sql .= " AND r.status = :status";
            $params['status'] = $filters['status'];
        }

        $sql .= " ORDER BY r.created_at DESC";

        if (!empty($filters['limit'])) {
            $sql .= " LIMIT " . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM reviews WHERE review_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function updateStatus(int $reviewId, string $status): bool
    {
        $stmt = $this->db->prepare('UPDATE reviews SET status = ? WHERE review_id = ?');
        return $stmt->execute([$status, $reviewId]);
    }

    public function delete(int $reviewId): bool
    {
        $stmt = $this->db->prepare('DELETE FROM reviews WHERE review_id = ?');
        return $stmt->execute([$reviewId]);
    }
}
