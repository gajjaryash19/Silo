<?php
declare(strict_types=1);

class CategoryDao extends BaseDao
{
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
            'slug' => $row['slug'] ?? '',
            'description' => $row['description'] ?? '',
            'product_count' => (int)($row['product_count'] ?? 0),
        ], $rows);
    }

    public function getAllSlugs(): array
    {
        return $this->db->query("SELECT slug FROM categories WHERE slug IS NOT NULL AND slug <> '' ORDER BY category_name")->fetchAll(PDO::FETCH_COLUMN);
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

    public function nameExists(string $name, ?int $excludeId = null): bool
    {
        if ($excludeId !== null) {
            $stmt = $this->db->prepare('SELECT 1 FROM categories WHERE LOWER(category_name) = LOWER(:name) AND category_id != :id');
            $stmt->execute(['name' => $name, 'id' => $excludeId]);
        } else {
            $stmt = $this->db->prepare('SELECT 1 FROM categories WHERE LOWER(category_name) = LOWER(:name)');
            $stmt->execute(['name' => $name]);
        }
        return (bool)$stmt->fetchColumn();
    }

    public function create(string $name, ?string $description = null, ?string $slug = null): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO categories (category_name, slug, description)
            VALUES (:name, :slug, :description)
            RETURNING category_id
        ');
        $stmt->execute(['name' => $name, 'slug' => $slug, 'description' => $description]);
        return (int)$stmt->fetchColumn();
    }

    public function update(int $id, string $name, ?string $description = null, ?string $slug = null): bool
    {
        if ($slug !== null && $slug !== '') {
            $stmt = $this->db->prepare('
                UPDATE categories SET category_name = :name, slug = :slug, description = :description
                WHERE category_id = :id
            ');
            return $stmt->execute(['name' => $name, 'slug' => $slug, 'description' => $description, 'id' => $id]);
        }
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
