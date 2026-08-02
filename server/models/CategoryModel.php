<?php
require_once dirname(__DIR__) . '/config/database.php';

class CategoryModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(): array
    {
        return $this->db->query('SELECT * FROM categories ORDER BY category_name ASC')->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM categories WHERE category_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function create(string $name, ?string $slug = null): int
    {
        $stmt = $this->db->prepare('INSERT INTO categories (category_name, slug) VALUES (?, ?)');
        $stmt->execute([$name, $slug]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $id, string $name, ?string $slug = null): bool
    {
        $stmt = $this->db->prepare('UPDATE categories SET category_name = ?, slug = ? WHERE category_id = ?');
        return $stmt->execute([$name, $slug, $id]);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM categories WHERE category_id = ?');
        return $stmt->execute([$id]);
    }
}
