<?php
declare(strict_types=1);

class CartDao extends BaseDao
{
    public function countItems(int $userId): int
    {
        $stmt = $this->db->prepare('SELECT COALESCE(SUM(quantity), 0) FROM cart WHERE user_id = :user_id');
        $stmt->execute(['user_id' => $userId]);
        return (int)$stmt->fetchColumn();
    }

    public function getCartSubtotal(int $userId): float
    {
        $stmt = $this->db->prepare('
            SELECT COALESCE(SUM(pv.price * c.quantity), 0) AS subtotal
            FROM cart c
            INNER JOIN product_variants pv ON pv.variant_id = c.variant_id
            WHERE c.user_id = :uid
        ');
        $stmt->execute(['uid' => $userId]);
        return (float)$stmt->fetchColumn();
    }

    public function getCartRowsForUser(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT c.cart_item_id, c.quantity, c.variant_id,
                   pv.color, pv.storage_gb, pv.ram_gb, pv.sku, pv.mrp, pv.price,
                   pv.stock_quantity, pv.reserved_quantity, pv.low_stock_threshold,
                   COALESCE((
                       SELECT SUM(ir.quantity) FROM inventory_reservations ir
                       WHERE ir.user_id = :uid_res AND ir.variant_id = pv.variant_id
                         AND ir.status = \'active\' AND ir.expires_at > CURRENT_TIMESTAMP
                   ), 0) AS my_reserved,
                   p.product_id, p.product_name, b.brand_name,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id AND pci.color = pv.color
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS color_image,
                   (SELECT image_url FROM product_color_images pci2
                    WHERE pci2.product_id = p.product_id
                    ORDER BY pci2.is_thumbnail DESC, pci2.image_id ASC LIMIT 1) AS fallback_image
            FROM cart c
            INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
            INNER JOIN products p ON pv.product_id = p.product_id
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            WHERE c.user_id = :uid
            ORDER BY c.added_at DESC
        ');
        $stmt->execute(['uid' => $userId, 'uid_res' => $userId]);
        return $stmt->fetchAll();
    }

    public function getCartForCheckoutForUpdate(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.price,
                   pv.stock_quantity, pv.reserved_quantity,
                   p.product_name, p.status AS product_status
            FROM cart c
            INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
            INNER JOIN products p ON pv.product_id = p.product_id
            WHERE c.user_id = :uid
            FOR UPDATE OF pv
        ');
        $stmt->execute(['uid' => $userId]);
        return $stmt->fetchAll();
    }

    public function getVariantForCart(int $variantId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT pv.stock_quantity, pv.reserved_quantity, p.status AS product_status
            FROM product_variants pv
            INNER JOIN products p ON p.product_id = pv.product_id
            WHERE pv.variant_id = :id
        ');
        $stmt->execute(['id' => $variantId]);
        return $stmt->fetch();
    }

    public function findCartItemByVariant(int $userId, int $variantId): array|false
    {
        $stmt = $this->db->prepare('SELECT cart_item_id, quantity FROM cart WHERE user_id = :uid AND variant_id = :vid');
        $stmt->execute(['uid' => $userId, 'vid' => $variantId]);
        return $stmt->fetch();
    }

    public function findCartItemWithStock(int $userId, int $cartItemId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT c.cart_item_id, c.variant_id, pv.stock_quantity, pv.reserved_quantity
            FROM cart c
            INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
            WHERE c.cart_item_id = :id AND c.user_id = :uid
        ');
        $stmt->execute(['id' => $cartItemId, 'uid' => $userId]);
        return $stmt->fetch();
    }

    public function addItem(int $userId, int $variantId, int $quantity): void
    {
        $this->db->prepare('INSERT INTO cart (user_id, variant_id, quantity) VALUES (:uid, :vid, :qty)')
            ->execute(['uid' => $userId, 'vid' => $variantId, 'qty' => $quantity]);
    }

    public function updateItemQuantity(int $cartItemId, int $quantity): void
    {
        $this->db->prepare('UPDATE cart SET quantity = :qty WHERE cart_item_id = :id')
            ->execute(['qty' => $quantity, 'id' => $cartItemId]);
    }

    public function deleteItem(int $cartItemId, ?int $userId = null): void
    {
        if ($userId !== null) {
            $this->db->prepare('DELETE FROM cart WHERE cart_item_id = :id AND user_id = :uid')
                ->execute(['id' => $cartItemId, 'uid' => $userId]);
            return;
        }
        $this->db->prepare('DELETE FROM cart WHERE cart_item_id = :id')->execute(['id' => $cartItemId]);
    }

    public function clearForUser(int $userId): void
    {
        $this->db->prepare('DELETE FROM cart WHERE user_id = :uid')->execute(['uid' => $userId]);
    }

    // Wishlist
    public function getWishlistProductIds(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT product_id FROM wishlist WHERE user_id = :uid');
        $stmt->execute(['uid' => $userId]);
        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    public function isWishlisted(int $userId, int $productId): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM wishlist WHERE user_id = :uid AND product_id = :pid');
        $stmt->execute(['uid' => $userId, 'pid' => $productId]);
        return (bool)$stmt->fetchColumn();
    }

    public function getWishlistItems(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT w.wishlist_item_id, w.added_at, p.product_id, p.product_name, b.brand_name,
                   (SELECT MIN(pv.price) FROM product_variants pv WHERE pv.product_id = p.product_id) AS starting_price,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS image_url
            FROM wishlist w
            INNER JOIN products p ON w.product_id = p.product_id
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            WHERE w.user_id = :uid
            ORDER BY w.added_at DESC
        ');
        $stmt->execute(['uid' => $userId]);
        return array_map(fn($r) => [
            'wishlist_item_id' => (int)$r['wishlist_item_id'],
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'brand_name' => $r['brand_name'] ?? '',
            'starting_price' => $r['starting_price'] !== null ? (float)$r['starting_price'] : 0.0,
            'image_src' => resolveProductImageUrl($r['image_url']),
            'added_at' => $r['added_at'],
        ], $stmt->fetchAll());
    }

    public function findWishlistItemId(int $userId, int $productId): ?int
    {
        $stmt = $this->db->prepare('SELECT wishlist_item_id FROM wishlist WHERE user_id = :uid AND product_id = :pid');
        $stmt->execute(['uid' => $userId, 'pid' => $productId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (int)$val : null;
    }

    public function addWishlistItem(int $userId, int $productId): void
    {
        $this->db->prepare('INSERT INTO wishlist (user_id, product_id) VALUES (:uid, :pid)')
            ->execute(['uid' => $userId, 'pid' => $productId]);
    }

    public function removeWishlistItem(int $wishlistItemId): void
    {
        $this->db->prepare('DELETE FROM wishlist WHERE wishlist_item_id = :id')->execute(['id' => $wishlistItemId]);
    }

    // Comparison
    public function getComparisonProductIds(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT product_id FROM product_comparisons WHERE user_id = :uid ORDER BY added_at ASC LIMIT 4');
        $stmt->execute(['uid' => $userId]);
        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    public function countComparisons(int $userId): int
    {
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM product_comparisons WHERE user_id = :uid');
        $stmt->execute(['uid' => $userId]);
        return (int)$stmt->fetchColumn();
    }

    public function isInComparison(int $userId, int $productId): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM product_comparisons WHERE user_id = :uid AND product_id = :pid');
        $stmt->execute(['uid' => $userId, 'pid' => $productId]);
        return (bool)$stmt->fetchColumn();
    }

    public function addComparison(int $userId, int $productId): void
    {
        $this->db->prepare('INSERT INTO product_comparisons (user_id, product_id) VALUES (:uid, :pid) ON CONFLICT DO NOTHING')
            ->execute(['uid' => $userId, 'pid' => $productId]);
    }

    public function removeComparison(int $userId, int $productId): void
    {
        $this->db->prepare('DELETE FROM product_comparisons WHERE user_id = :uid AND product_id = :pid')
            ->execute(['uid' => $userId, 'pid' => $productId]);
    }

    public function clearComparisons(int $userId): void
    {
        $this->db->prepare('DELETE FROM product_comparisons WHERE user_id = :uid')->execute(['uid' => $userId]);
    }
}
