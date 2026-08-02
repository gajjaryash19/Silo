<?php
require_once dirname(__DIR__) . '/config/database.php';

class OrderModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        // TODO: migrate order query logic from server/api/admin/orders.php
        return [];
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM orders WHERE order_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        $stmt = $this->db->prepare('UPDATE orders SET status = ? WHERE order_id = ?');
        return $stmt->execute([$status, $orderId]);
    }
}
