<?php
declare(strict_types=1);

class ProductDao extends BaseDao
{
    public function getCatalog(array $filters = []): array
    {
        $sql = "
            SELECT p.product_id, p.product_name, p.description, p.brand_id, p.category_id,
                   p.status, p.created_at, b.brand_name, b.slug AS brand_slug,
                   c.category_name, c.slug AS category_slug,
                   MIN(pv.price) AS starting_price,
                   MAX(pv.price) AS max_price,
                   (SELECT pv_mrp.mrp FROM product_variants pv_mrp
                    WHERE pv_mrp.product_id = p.product_id
                    ORDER BY pv_mrp.price ASC, pv_mrp.variant_id ASC LIMIT 1) AS starting_mrp,
                   COALESCE(SUM(GREATEST(0, pv.stock_quantity - pv.reserved_quantity)), 0) AS total_stock,
                   COALESCE(SUM(pv.stock_quantity), 0) AS physical_stock,
                   COUNT(DISTINCT pv.variant_id) AS variant_count,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS image_url,
                   (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews r
                    WHERE r.product_id = p.product_id AND r.status = 'approved') AS avg_rating,
                   (SELECT COUNT(*) FROM reviews r
                    WHERE r.product_id = p.product_id AND r.status = 'approved') AS review_count
            FROM products p
            INNER JOIN product_variants pv ON p.product_id = pv.product_id
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE LOWER(p.status) <> 'inactive'
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (p.product_name ILIKE :search1 OR p.description ILIKE :search2 OR b.brand_name ILIKE :search3)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
        }
        if (!empty($filters['brand'])) {
            $sql .= ' AND (LOWER(b.brand_name) = LOWER(:brand) OR LOWER(b.slug) = LOWER(:brand_slug))';
            $params['brand'] = $filters['brand'];
            $params['brand_slug'] = slugify((string)$filters['brand']);
        }
        if (!empty($filters['category_slug'])) {
            $sql .= ' AND (LOWER(c.slug) = LOWER(:cat_slug) OR LOWER(c.category_name) = LOWER(:cat_name))';
            $params['cat_slug'] = $filters['category_slug'];
            $params['cat_name'] = $filters['category_raw'] ?? $filters['category_slug'];
        }
        $having = [];
        if (isset($filters['min_price']) && $filters['min_price'] !== '' && $filters['min_price'] !== null) {
            $having[] = 'MAX(pv.price) >= :min_price';
            $params['min_price'] = (float)$filters['min_price'];
        }
        if (isset($filters['max_price']) && $filters['max_price'] !== '' && $filters['max_price'] !== null) {
            $having[] = 'MIN(pv.price) <= :max_price';
            $params['max_price'] = (float)$filters['max_price'];
        }

        $sql .= ' GROUP BY p.product_id, b.brand_name, b.slug, c.category_name, c.slug';
        if (!empty($having)) {
            $sql .= ' HAVING ' . implode(' AND ', $having);
        }

        $sort = $filters['sort'] ?? 'newest';
        $sql .= match ($sort) {
            'price_asc' => ' ORDER BY MIN(pv.price) ASC, p.created_at DESC',
            'price_desc' => ' ORDER BY MIN(pv.price) DESC, p.created_at DESC',
            'rating' => ' ORDER BY avg_rating DESC NULLS LAST, review_count DESC',
            'name' => ' ORDER BY p.product_name ASC',
            default => ' ORDER BY p.created_at DESC',
        };

        if (!empty($filters['limit'])) {
            $sql .= ' LIMIT ' . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(function ($r) {
            $discount = computeDiscountMeta(
                (float)$r['starting_price'],
                $r['starting_mrp'] !== null ? (float)$r['starting_mrp'] : null
            );
            return [
                'product_id' => (int)$r['product_id'],
                'product_name' => $r['product_name'],
                'description' => $r['description'] ?? '',
                'brand_id' => $r['brand_id'] !== null ? (int)$r['brand_id'] : null,
                'brand_name' => $r['brand_name'] ?? '',
                'brand_slug' => $r['brand_slug'] ?? '',
                'category_id' => $r['category_id'] !== null ? (int)$r['category_id'] : null,
                'category_name' => $r['category_name'] ?? '',
                'category_slug' => $r['category_slug'] ?? '',
                'status' => $r['status'] ?? 'Active',
                'starting_price' => (float)$r['starting_price'],
                'max_price' => (float)$r['max_price'],
                'mrp' => $discount['mrp'],
                'discount_percent' => $discount['discount_percent'],
                'savings' => $discount['savings'],
                'total_stock' => (int)$r['total_stock'],
                'physical_stock' => (int)$r['physical_stock'],
                'variant_count' => (int)$r['variant_count'],
                'image_url' => $r['image_url'],
                'image_src' => resolveProductImageUrl($r['image_url']),
                'avg_rating' => $r['avg_rating'] !== null ? (float)$r['avg_rating'] : 0.0,
                'review_count' => (int)$r['review_count'],
                'created_at' => $r['created_at'],
            ];
        }, $stmt->fetchAll());
    }

    public function getAdminList(array $filters = []): array
    {
        $sql = "
            SELECT p.product_id, p.product_name, p.brand_id, p.category_id, p.status, p.created_at,
                   b.brand_name, b.slug AS brand_slug, c.category_name, c.slug AS category_slug,
                   COUNT(DISTINCT pv.variant_id) AS variant_count,
                   COALESCE(SUM(pv.stock_quantity), 0) AS total_stock,
                   MIN(pv.price) AS min_price,
                   MAX(pv.price) AS max_price,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS image_url
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            LEFT JOIN product_variants pv ON p.product_id = pv.product_id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (p.product_name ILIKE :search1 OR b.brand_name ILIKE :search2 OR c.category_name ILIKE :search3)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
        }
        if (!empty($filters['brand_id'])) {
            $sql .= ' AND p.brand_id = :brand_id';
            $params['brand_id'] = (int)$filters['brand_id'];
        }
        if (!empty($filters['category_id'])) {
            $sql .= ' AND p.category_id = :category_id';
            $params['category_id'] = (int)$filters['category_id'];
        }

        $sql .= ' GROUP BY p.product_id, b.brand_name, b.slug, c.category_name, c.slug ORDER BY p.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(fn($r) => [
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'brand_id' => $r['brand_id'] !== null ? (int)$r['brand_id'] : null,
            'brand_name' => $r['brand_name'] ?? '',
            'brand_slug' => $r['brand_slug'] ?? '',
            'category_id' => $r['category_id'] !== null ? (int)$r['category_id'] : null,
            'category_name' => $r['category_name'] ?? '',
            'category_slug' => $r['category_slug'] ?? '',
            'status' => $r['status'] ?? 'Active',
            'variant_count' => (int)$r['variant_count'],
            'total_stock' => (int)$r['total_stock'],
            'min_price' => $r['min_price'] !== null ? (float)$r['min_price'] : null,
            'max_price' => $r['max_price'] !== null ? (float)$r['max_price'] : null,
            'image_url' => $r['image_url'],
            'image_src' => resolveProductImageUrl($r['image_url']),
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }

    public function findDetail(int $productId, bool $includeAllReviews = false): array|false
    {
        $stmt = $this->db->prepare('
            SELECT p.*, b.brand_name, c.category_name
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_id = :id
        ');
        $stmt->execute(['id' => $productId]);
        $product = $stmt->fetch();
        if (!$product) {
            return false;
        }

        $specs = [];
        if (!empty($product['specifications'])) {
            $decoded = is_array($product['specifications'])
                ? $product['specifications']
                : json_decode((string)$product['specifications'], true);
            if (is_array($decoded)) {
                $specs = $decoded;
            }
        }

        $varStmt = $this->db->prepare('SELECT * FROM product_variants WHERE product_id = :id ORDER BY price ASC, variant_id ASC');
        $varStmt->execute(['id' => $productId]);
        $variants = array_map(function ($v) {
            $price = (float)$v['price'];
            $stock = (int)$v['stock_quantity'];
            $reserved = (int)($v['reserved_quantity'] ?? 0);
            $discount = computeDiscountMeta($price, $v['mrp'] !== null ? (float)$v['mrp'] : null);
            return [
                'variant_id' => (int)$v['variant_id'],
                'product_id' => (int)$v['product_id'],
                'sku' => $v['sku'] ?? '',
                'color' => $v['color'] ?? '',
                'storage_gb' => $v['storage_gb'] !== null ? (int)$v['storage_gb'] : 0,
                'ram_gb' => $v['ram_gb'] !== null ? (int)$v['ram_gb'] : 0,
                'price' => $price,
                'mrp' => $discount['mrp'],
                'discount_percent' => $discount['discount_percent'],
                'savings' => $discount['savings'],
                'stock_quantity' => max(0, $stock - $reserved),
                'physical_stock' => $stock,
                'reserved_quantity' => $reserved,
                'low_stock_threshold' => (int)($v['low_stock_threshold'] ?? 5),
            ];
        }, $varStmt->fetchAll());

        $imgStmt = $this->db->prepare('SELECT * FROM product_color_images WHERE product_id = :id ORDER BY is_thumbnail DESC, image_id ASC');
        $imgStmt->execute(['id' => $productId]);
        $images = array_map(fn($img) => [
            'image_id' => (int)$img['image_id'],
            'product_id' => (int)$img['product_id'],
            'color' => $img['color'],
            'image_url' => $img['image_url'],
            'image_src' => resolveProductImageUrl($img['image_url']),
            'is_thumbnail' => (bool)$img['is_thumbnail'],
        ], $imgStmt->fetchAll());

        $revSql = "
            SELECT r.review_id, r.product_id, r.user_id, r.rating, r.comment, r.status, r.created_at,
                   u.full_name,
                   EXISTS (
                       SELECT 1 FROM order_items oi
                       INNER JOIN orders o ON oi.order_id = o.order_id
                       INNER JOIN product_variants pv ON oi.variant_id = pv.variant_id
                       WHERE o.user_id = r.user_id AND pv.product_id = r.product_id
                   ) AS is_verified
            FROM reviews r
            INNER JOIN users u ON r.user_id = u.id
            WHERE r.product_id = :id
        ";
        if (!$includeAllReviews) {
            $revSql .= " AND r.status = 'approved'";
        }
        $revSql .= ' ORDER BY r.created_at DESC';

        $revStmt = $this->db->prepare($revSql);
        $revStmt->execute(['id' => $productId]);
        $reviews = array_map(fn($r) => [
            'review_id' => (int)$r['review_id'],
            'product_id' => (int)$r['product_id'],
            'user_id' => (int)$r['user_id'],
            'rating' => (int)$r['rating'],
            'comment' => $r['comment'] ?? '',
            'status' => $r['status'],
            'full_name' => $r['full_name'],
            'is_verified' => (bool)$r['is_verified'],
            'created_at' => $r['created_at'],
        ], $revStmt->fetchAll());

        $totalReviews = count($reviews);
        $avgRating = $totalReviews > 0
            ? round(array_sum(array_column($reviews, 'rating')) / $totalReviews, 1)
            : 0.0;

        return [
            'product_id' => (int)$product['product_id'],
            'product_name' => $product['product_name'],
            'description' => $product['description'] ?? '',
            'brand_id' => $product['brand_id'] !== null ? (int)$product['brand_id'] : null,
            'brand_name' => $product['brand_name'] ?? '',
            'category_id' => $product['category_id'] !== null ? (int)$product['category_id'] : null,
            'category_name' => $product['category_name'] ?? '',
            'status' => $product['status'] ?? 'Active',
            'condition' => $product['condition'] ?? 'New',
            'specifications' => $specs,
            'created_at' => $product['created_at'],
            'variants' => $variants,
            'images' => $images,
            'reviews' => $reviews,
            'avg_rating' => $avgRating,
            'review_count' => $totalReviews,
        ];
    }

    public function exists(int $productId): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM products WHERE product_id = :id');
        $stmt->execute(['id' => $productId]);
        return (bool)$stmt->fetchColumn();
    }

    public function countAll(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM products')->fetchColumn();
    }

    public function getActiveIds(): array
    {
        return $this->db->query("SELECT product_id FROM products WHERE LOWER(status) <> 'inactive' ORDER BY product_id")->fetchAll(PDO::FETCH_COLUMN);
    }

    public function getProductWithBrandName(int $productId): array|false
    {
        $stmt = $this->db->prepare('SELECT p.product_name, b.brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.brand_id WHERE p.product_id = :id');
        $stmt->execute(['id' => $productId]);
        return $stmt->fetch();
    }

    public function createProduct(string $name, string $desc, ?int $brandId, ?int $categoryId, string $status, string $specsJson): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO products (product_name, description, brand_id, category_id, status, specifications)
            VALUES (:name, :desc, :bid, :cid, :status, :specs::jsonb)
            RETURNING product_id
        ');
        $stmt->execute([
            'name' => $name,
            'desc' => $desc,
            'bid' => $brandId,
            'cid' => $categoryId,
            'status' => $status,
            'specs' => $specsJson,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function updateProduct(int $productId, string $name, string $desc, ?int $brandId, ?int $categoryId, string $status, string $specsJson): void
    {
        $this->db->prepare('
            UPDATE products
            SET product_name = :name, description = :desc, brand_id = :bid,
                category_id = :cid, status = :status, specifications = :specs::jsonb
            WHERE product_id = :id
        ')->execute([
            'name' => $name,
            'desc' => $desc,
            'bid' => $brandId,
            'cid' => $categoryId,
            'status' => $status,
            'specs' => $specsJson,
            'id' => $productId,
        ]);
    }

    public function deleteProduct(int $productId): void
    {
        $this->db->prepare('DELETE FROM products WHERE product_id = :id')->execute(['id' => $productId]);
    }

    public function createVariant(int $productId, string $color, int $storage, int $ram, string $sku, ?float $mrp, float $price, int $stock, int $threshold): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, sku, mrp, price, stock_quantity, low_stock_threshold)
            VALUES (:pid, :color, :storage, :ram, NULLIF(:sku, \'\'), :mrp, :price, :stock, :thresh)
            RETURNING variant_id
        ');
        $stmt->execute([
            'pid' => $productId,
            'color' => $color,
            'storage' => $storage,
            'ram' => $ram,
            'sku' => $sku,
            'mrp' => $mrp,
            'price' => $price,
            'stock' => $stock,
            'thresh' => $threshold,
        ]);
        return (int)$stmt->fetchColumn();
    }

    public function setVariantSku(int $variantId, string $sku): void
    {
        $this->db->prepare('UPDATE product_variants SET sku = :sku WHERE variant_id = :vid')
            ->execute(['sku' => $sku, 'vid' => $variantId]);
    }

    public function findVariantForUpdate(int $variantId, int $productId): array|false
    {
        $stmt = $this->db->prepare('SELECT color, stock_quantity, reserved_quantity, low_stock_threshold, sku, mrp FROM product_variants WHERE variant_id = :vid AND product_id = :pid FOR UPDATE');
        $stmt->execute(['vid' => $variantId, 'pid' => $productId]);
        return $stmt->fetch();
    }

    public function updateVariant(int $variantId, int $productId, string $color, int $storage, int $ram, string $sku, ?float $mrp, float $price, int $stock, int $threshold): void
    {
        $this->db->prepare('
            UPDATE product_variants
            SET color = :color, storage_gb = :storage, ram_gb = :ram, sku = :sku, mrp = :mrp,
                price = :price, stock_quantity = :stock, low_stock_threshold = :thresh
            WHERE variant_id = :vid AND product_id = :pid
        ')->execute([
            'color' => $color,
            'storage' => $storage,
            'ram' => $ram,
            'sku' => $sku,
            'mrp' => $mrp,
            'price' => $price,
            'stock' => $stock,
            'thresh' => $threshold,
            'vid' => $variantId,
            'pid' => $productId,
        ]);
    }

    public function findVariantColor(int $variantId, int $productId): ?string
    {
        $stmt = $this->db->prepare('SELECT color FROM product_variants WHERE variant_id = :vid AND product_id = :pid');
        $stmt->execute(['vid' => $variantId, 'pid' => $productId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (string)$val : null;
    }

    public function deleteVariant(int $variantId, int $productId): void
    {
        $this->db->prepare('DELETE FROM product_variants WHERE variant_id = :vid AND product_id = :pid')
            ->execute(['vid' => $variantId, 'pid' => $productId]);
    }

    public function countVariantsByColor(int $productId, string $color): int
    {
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM product_variants WHERE product_id = :pid AND color = :color');
        $stmt->execute(['pid' => $productId, 'color' => $color]);
        return (int)$stmt->fetchColumn();
    }

    public function decrementVariantStock(int $variantId, int $qty): void
    {
        $this->db->prepare('UPDATE product_variants SET stock_quantity = stock_quantity - :qty WHERE variant_id = :vid')
            ->execute(['qty' => $qty, 'vid' => $variantId]);
    }

    // Images
    public function hasColorThumbnail(int $productId, string $color): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM product_color_images WHERE product_id = :pid AND color = :color AND is_thumbnail = TRUE LIMIT 1');
        $stmt->execute(['pid' => $productId, 'color' => $color]);
        return (bool)$stmt->fetchColumn();
    }

    public function insertColorImage(int $productId, string $color, string $relativeUrl, bool $isThumb): void
    {
        $stmt = $this->db->prepare('
            INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail)
            VALUES (:pid, :color, :url, :is_thumb)
        ');
        $stmt->bindValue('pid', $productId, PDO::PARAM_INT);
        $stmt->bindValue('color', $color);
        $stmt->bindValue('url', $relativeUrl);
        $stmt->bindValue('is_thumb', $isThumb, PDO::PARAM_BOOL);
        $stmt->execute();
    }

    public function renameImageColors(int $productId, string $oldColor, string $newColor): void
    {
        $this->db->prepare('UPDATE product_color_images SET color = :newc WHERE product_id = :pid AND color = :oldc')
            ->execute(['newc' => $newColor, 'pid' => $productId, 'oldc' => $oldColor]);
    }

    public function getImageUrlsForProduct(int $productId, ?string $color = null): array
    {
        if ($color !== null) {
            $stmt = $this->db->prepare('SELECT image_url FROM product_color_images WHERE product_id = :pid AND color = :color');
            $stmt->execute(['pid' => $productId, 'color' => $color]);
        } else {
            $stmt = $this->db->prepare('SELECT image_url FROM product_color_images WHERE product_id = :id');
            $stmt->execute(['id' => $productId]);
        }
        return $stmt->fetchAll(PDO::FETCH_COLUMN);
    }

    public function deleteImagesByColor(int $productId, string $color): void
    {
        $this->db->prepare('DELETE FROM product_color_images WHERE product_id = :pid AND color = :color')
            ->execute(['pid' => $productId, 'color' => $color]);
    }

    public function findImageById(int $imageId): array|false
    {
        $stmt = $this->db->prepare('SELECT image_url, is_thumbnail, product_id, color FROM product_color_images WHERE image_id = :id');
        $stmt->execute(['id' => $imageId]);
        return $stmt->fetch();
    }

    public function deleteImageById(int $imageId): void
    {
        $this->db->prepare('DELETE FROM product_color_images WHERE image_id = :id')->execute(['id' => $imageId]);
    }

    public function setThumbnail(int $imageId, int $productId, string $color): void
    {
        $this->db->prepare('UPDATE product_color_images SET is_thumbnail = FALSE WHERE product_id = :pid AND color = :color')
            ->execute(['pid' => $productId, 'color' => $color]);
        $this->db->prepare('UPDATE product_color_images SET is_thumbnail = TRUE WHERE image_id = :id')
            ->execute(['id' => $imageId]);
    }
}
