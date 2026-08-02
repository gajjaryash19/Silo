<?php
require_once dirname(__DIR__) . '/config/database.php';

class ReviewModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(string $status = 'all'): array
    {
        // TODO: migrate review query logic from server/api/admin/reviews.php
        return [];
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
