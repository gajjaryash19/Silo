<?php
require_once dirname(__DIR__) . '/config/database.php';

class ReviewModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "
            SELECT r.*, p.product_name, u.full_name, u.email,
                   EXISTS (
                       SELECT 1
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
            $sql .= ' AND (p.product_name ILIKE :search1 OR u.full_name ILIKE :search2 OR r.comment ILIKE :search3)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
        }
        if (!empty($filters['status']) && strtolower($filters['status']) !== 'all') {
            $sql .= ' AND r.status = :status';
            $params['status'] = $filters['status'];
        }

        $sql .= ' ORDER BY r.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return array_map(fn($r) => [
            'review_id' => (int)$r['review_id'],
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'user_id' => (int)$r['user_id'],
            'full_name' => $r['full_name'],
            'email' => $r['email'],
            'rating' => (int)$r['rating'],
            'comment' => $r['comment'] ?? '',
            'status' => $r['status'],
            'verified_purchase' => (bool)$r['verified_purchase'],
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }

    public function updateStatus(int $reviewId, string $status): bool
    {
        $stmt = $this->db->prepare('UPDATE reviews SET status = :status WHERE review_id = :id');
        return $stmt->execute(['status' => $status, 'id' => $reviewId]);
    }

    public function delete(int $reviewId): bool
    {
        $stmt = $this->db->prepare('DELETE FROM reviews WHERE review_id = :id');
        return $stmt->execute(['id' => $reviewId]);
    }
}
