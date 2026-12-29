<?php
declare(strict_types=1);

class ReviewDao extends BaseDao
{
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

    public function getFeatured(int $limit = 3): array
    {
        $stmt = $this->db->prepare("
            SELECT r.review_id, r.comment, r.rating, r.created_at, u.full_name, p.product_name
            FROM reviews r
            INNER JOIN users u ON r.user_id = u.id
            INNER JOIN products p ON r.product_id = p.product_id
            WHERE r.status = 'approved' AND r.rating >= 4
            ORDER BY r.created_at DESC
            LIMIT :lim
        ");
        $stmt->bindValue('lim', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return array_map(fn($r) => [
            'review_id' => (int)$r['review_id'],
            'comment' => $r['comment'] ?? '',
            'rating' => (int)$r['rating'],
            'full_name' => $r['full_name'],
            'product_name' => $r['product_name'],
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }

    public function create(int $productId, int $userId, int $rating, string $comment): void
    {
        $this->db->prepare("
            INSERT INTO reviews (product_id, user_id, rating, comment, status)
            VALUES (:pid, :uid, :rating, :comment, 'pending')
        ")->execute([
            'pid' => $productId,
            'uid' => $userId,
            'rating' => $rating,
            'comment' => $comment,
        ]);
    }

    public function updateStatus(int $reviewId, string $status): bool
    {
        return $this->db->prepare('UPDATE reviews SET status = :status WHERE review_id = :id')
            ->execute(['status' => $status, 'id' => $reviewId]);
    }

    public function delete(int $reviewId): bool
    {
        return $this->db->prepare('DELETE FROM reviews WHERE review_id = :id')
            ->execute(['id' => $reviewId]);
    }

    public function countPending(): int
    {
        return (int)$this->db->query("SELECT COUNT(*) FROM reviews WHERE status = 'pending'")->fetchColumn();
    }
}
