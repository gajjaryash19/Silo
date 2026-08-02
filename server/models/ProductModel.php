<?php
require_once dirname(__DIR__) . '/config/database.php';
class ProductModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        // TODO: migrate product query logic from server/api/admin/products.php
        return [];
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM products WHERE product_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function create(array $data): int
    {
        // TODO: implement
        return 0;
    }

    public function update(int $id, array $data): bool
    {
        // TODO: implement
        return false;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM products WHERE product_id = ?');
        return $stmt->execute([$id]);
    }
}
