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
        // TODO: migrate return query logic from server/api/admin/returns.php
        return [];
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
