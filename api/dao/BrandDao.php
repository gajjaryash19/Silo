<?php
declare(strict_types=1);

class BrandDao extends BaseDao
{
    public function getAll(?int $limit = null): array
    {
        $sql = '
            SELECT b.*,
                   (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.brand_id) AS product_count
            FROM brands b
            ORDER BY b.brand_name ASC
        ';
        if ($limit !== null && $limit > 0) {
            $sql .= ' LIMIT ' . (int)$limit;
        }
        return array_map(fn($row) => [
            'brand_id' => (int)$row['brand_id'],
            'brand_name' => $row['brand_name'],
            'slug' => $row['slug'] ?? '',
            'brand_logo_url' => $row['brand_logo_url'],
            'logo_src' => resolveBrandLogoUrl($row['brand_logo_url']),
            'product_count' => (int)($row['product_count'] ?? 0),
        ], $this->db->query($sql)->fetchAll());
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM brands WHERE brand_id = :id');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            return false;
        }
        $row['brand_id'] = (int)$row['brand_id'];
        $row['logo_src'] = resolveBrandLogoUrl($row['brand_logo_url']);
        return $row;
    }

    public function nameExists(string $name, ?int $excludeId = null): bool
    {
        if ($excludeId !== null) {
            $stmt = $this->db->prepare('SELECT 1 FROM brands WHERE LOWER(brand_name) = LOWER(:name) AND brand_id != :id');
            $stmt->execute(['name' => $name, 'id' => $excludeId]);
        } else {
            $stmt = $this->db->prepare('SELECT 1 FROM brands WHERE LOWER(brand_name) = LOWER(:name)');
            $stmt->execute(['name' => $name]);
        }
        return (bool)$stmt->fetchColumn();
    }

    public function getNameById(?int $brandId): string
    {
        if (!$brandId) {
            return 'Generic';
        }
        $stmt = $this->db->prepare('SELECT brand_name FROM brands WHERE brand_id = :id');
        $stmt->execute(['id' => $brandId]);
        return (string)($stmt->fetchColumn() ?: 'Generic');
    }

    public function create(string $name, ?string $logoUrl = null, ?string $slug = null): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO brands (brand_name, slug, brand_logo_url)
            VALUES (:name, :slug, :logo)
            RETURNING brand_id
        ');
        $stmt->execute(['name' => $name, 'slug' => $slug, 'logo' => $logoUrl]);
        return (int)$stmt->fetchColumn();
    }

    public function update(int $id, string $name, ?string $logoUrl = null, bool $updateLogo = false, ?string $slug = null): bool
    {
        if ($updateLogo) {
            $stmt = $this->db->prepare('
                UPDATE brands SET brand_name = :name, slug = COALESCE(:slug, slug), brand_logo_url = :logo
                WHERE brand_id = :id
            ');
            return $stmt->execute(['name' => $name, 'slug' => $slug, 'logo' => $logoUrl, 'id' => $id]);
        }
        $stmt = $this->db->prepare('UPDATE brands SET brand_name = :name, slug = COALESCE(:slug, slug) WHERE brand_id = :id');
        return $stmt->execute(['name' => $name, 'slug' => $slug, 'id' => $id]);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM brands WHERE brand_id = :id');
        return $stmt->execute(['id' => $id]);
    }

    public function countAll(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM brands')->fetchColumn();
    }
}
