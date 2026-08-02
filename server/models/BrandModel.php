<?php
require_once dirname(__DIR__) . '/config/database.php';

class BrandModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(): array
    {
        return $this->db->query('SELECT * FROM brands ORDER BY brand_name ASC')->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM brands WHERE brand_id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function create(string $name, ?string $logoUrl = null): int
    {
        $stmt = $this->db->prepare('INSERT INTO brands (brand_name, logo_url) VALUES (?, ?)');
        $stmt->execute([$name, $logoUrl]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $id, string $name, ?string $logoUrl = null): bool
    {
        $stmt = $this->db->prepare('UPDATE brands SET brand_name = ?, logo_url = ? WHERE brand_id = ?');
        return $stmt->execute([$name, $logoUrl, $id]);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM brands WHERE brand_id = ?');
        return $stmt->execute([$id]);
    }
}
