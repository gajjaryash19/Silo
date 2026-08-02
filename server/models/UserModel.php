<?php
require_once dirname(__DIR__) . '/config/database.php';

class UserModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        // TODO: migrate user query logic from server/api/admin/ and controllers/AuthController.php
        return [];
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE user_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findByEmail(string $email): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$email]);
        return $stmt->fetch();
    }

    public function updateStatus(int $userId, int $isActive): bool
    {
        $stmt = $this->db->prepare('UPDATE users SET is_active = ? WHERE user_id = ?');
        return $stmt->execute([$isActive, $userId]);
    }
}
