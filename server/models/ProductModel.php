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
        $sql = "
            SELECT p.product_id, p.product_name, p.description, p.brand_id, p.category_id, p.created_at,
                   b.brand_name, c.category_name,
                   MIN(pv.price) as min_price, MAX(pv.price) as max_price,
                   SUM(pv.stock_quantity) as total_stock,
                   COUNT(pv.variant_id) as variant_count
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            LEFT JOIN product_variants pv ON p.product_id = pv.product_id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= " AND (p.product_name LIKE :search OR b.brand_name LIKE :search OR c.category_name LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }
        if (!empty($filters['brand_id'])) {
            $sql .= " AND p.brand_id = :brand_id";
            $params['brand_id'] = $filters['brand_id'];
        }
        if (!empty($filters['category_id'])) {
            $sql .= " AND p.category_id = :category_id";
            $params['category_id'] = $filters['category_id'];
        }

        $sql .= " GROUP BY p.product_id ORDER BY p.created_at DESC";

        if (!empty($filters['limit'])) {
            $sql .= " LIMIT " . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare("
            SELECT p.*, b.brand_name, c.category_name
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_id = :id
        ");
        $stmt->execute(['id' => $id]);
        $product = $stmt->fetch();

        if (!$product) {
            return false;
        }

        // Fetch variants
        $vStmt = $this->db->prepare("SELECT * FROM product_variants WHERE product_id = :id ORDER BY price ASC");
        $vStmt->execute(['id' => $id]);
        $product['variants'] = $vStmt->fetchAll();

        // Fetch images
        $iStmt = $this->db->prepare("SELECT * FROM product_color_images WHERE product_id = :id ORDER BY is_thumbnail DESC, image_id ASC");
        $iStmt->execute(['id' => $id]);
        $product['images'] = $iStmt->fetchAll();

        return $product;
    }

    public function create(array $data): int
    {
        $stmt = $this->db->prepare("
            INSERT INTO products (product_name, description, brand_id, category_id)
            VALUES (:product_name, :description, :brand_id, :category_id)
        ");
        $stmt->execute([
            'product_name' => $data['product_name'],
            'description'  => $data['description'] ?? '',
            'brand_id'     => $data['brand_id'],
            'category_id'  => $data['category_id']
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $id, array $data): bool
    {
        $stmt = $this->db->prepare("
            UPDATE products
            SET product_name = :product_name,
                description = :description,
                brand_id = :brand_id,
                category_id = :category_id
            WHERE product_id = :id
        ");
        return $stmt->execute([
            'product_name' => $data['product_name'],
            'description'  => $data['description'] ?? '',
            'brand_id'     => $data['brand_id'],
            'category_id'  => $data['category_id'],
            'id'           => $id
        ]);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM products WHERE product_id = ?');
        return $stmt->execute([$id]);
    }
}
