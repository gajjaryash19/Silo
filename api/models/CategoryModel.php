<?php
require_once dirname(__DIR__) . '/config/database.php';

class CategoryModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(): array
    {
        $rows = $this->db->query('
            SELECT c.*,
                   (SELECT COUNT(*) FROM products p WHERE p.category_id = c.category_id) AS product_count
            FROM categories c
            ORDER BY c.category_name ASC
        ')->fetchAll();
        return array_map(fn($row) => [
            'category_id' => (int)$row['category_id'],
            'category_name' => $row['category_name'],
            'description' => $row['description'] ?? '',
            'product_count' => (int)($row['product_count'] ?? 0),
        ], $rows);
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM categories WHERE category_id = :id');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            return false;
        }
        $row['category_id'] = (int)$row['category_id'];
        return $row;
    }

    public function create(string $name, ?string $description = null): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO categories (category_name, description)
            VALUES (:name, :description)
            RETURNING category_id
        ');
        $stmt->execute(['name' => $name, 'description' => $description]);
        return (int)$stmt->fetchColumn();
    }

    public function update(int $id, string $name, ?string $description = null): bool
    {
        $stmt = $this->db->prepare('
            UPDATE categories SET category_name = :name, description = :description
            WHERE category_id = :id
        ');
        return $stmt->execute(['name' => $name, 'description' => $description, 'id' => $id]);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM categories WHERE category_id = :id');
        return $stmt->execute(['id' => $id]);
    }
}
