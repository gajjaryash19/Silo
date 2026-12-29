<?php
declare(strict_types=1);

class CartService
{
    private CartDao $carts;
    private InventoryDao $inventory;

    public function __construct()
    {
        $this->carts = new CartDao();
        $this->inventory = new InventoryDao();
    }

    public function getCart(int $userId): array
    {
        $this->inventory->releaseExpiredReservations();
        return $this->buildPayload($userId);
    }

    public function addItem(int $userId, int $variantId, int $quantity): array
    {
        $this->inventory->releaseExpiredReservations();
        if ($variantId <= 0 || $quantity <= 0) {
            throw new BadRequestException('Invalid item configuration or quantity.');
        }

        $variant = $this->carts->getVariantForCart($variantId);
        if (!$variant || strtolower((string)$variant['product_status']) === 'inactive') {
            throw new NotFoundException('Selected product variant is unavailable.');
        }

        $myReserved = $this->inventory->getUserReservedForVariant($userId, $variantId);
        $stock = max(0, (int)$variant['stock_quantity'] - max(0, (int)$variant['reserved_quantity'] - $myReserved));
        $existing = $this->carts->findCartItemByVariant($userId, $variantId);

        if ($existing) {
            $newQty = (int)$existing['quantity'] + $quantity;
            if ($newQty > $stock) {
                throw new BadRequestException("Only {$stock} items available in stock.");
            }
            $this->carts->updateItemQuantity((int)$existing['cart_item_id'], $newQty);
        } else {
            if ($quantity > $stock) {
                throw new BadRequestException("Only {$stock} items available in stock.");
            }
            $this->carts->addItem($userId, $variantId, $quantity);
        }

        return $this->buildPayload($userId);
    }

    public function updateItem(int $userId, int $cartItemId, int $quantity): array
    {
        $this->inventory->releaseExpiredReservations();
        if ($cartItemId <= 0 || $quantity < 0) {
            throw new BadRequestException('Invalid update parameters.');
        }

        $item = $this->carts->findCartItemWithStock($userId, $cartItemId);
        if (!$item) {
            throw new NotFoundException('Cart item not found.');
        }

        if ($quantity === 0) {
            $this->carts->deleteItem($cartItemId);
            return [
                'message' => 'Item removed from cart.',
                'data' => array_merge(['removed' => true], $this->buildPayload($userId)),
            ];
        }

        $myReserved = $this->inventory->getUserReservedForVariant($userId, (int)$item['variant_id']);
        $stock = max(0, (int)$item['stock_quantity'] - max(0, (int)$item['reserved_quantity'] - $myReserved));
        if ($quantity > $stock) {
            throw new BadRequestException("Only {$stock} items available in stock.");
        }

        $this->carts->updateItemQuantity($cartItemId, $quantity);
        return [
            'message' => 'Quantity updated.',
            'data' => array_merge(['removed' => false], $this->buildPayload($userId)),
        ];
    }

    public function removeItem(int $userId, int $cartItemId): array
    {
        $this->inventory->releaseExpiredReservations();
        if ($cartItemId <= 0) {
            throw new BadRequestException('Invalid cart item reference.');
        }
        $this->carts->deleteItem($cartItemId, $userId);
        return $this->buildPayload($userId);
    }

    public function clearCart(int $userId): array
    {
        $this->inventory->releaseExpiredReservations();
        $this->carts->clearForUser($userId);
        return $this->buildPayload($userId);
    }

    public function getReservationStatus(int $userId): array
    {
        $this->inventory->releaseExpiredReservations();
        $expiresAt = $this->inventory->getUserActiveReservationExpiry($userId);
        return [
            'active' => $expiresAt !== null,
            'expires_at' => $expiresAt,
        ];
    }

    public function reserveCart(int $userId, int $ttlMinutes = 15): array
    {
        $ttlMinutes = max(5, min(60, $ttlMinutes));
        $this->inventory->beginTransaction();
        $this->inventory->releaseExpiredReservations();
        $this->inventory->releaseUserReservations($userId, 'released');

        $items = $this->carts->getCartForCheckoutForUpdate($userId);
        if (count($items) === 0) {
            $this->inventory->commit();
            throw new BadRequestException('Your cart is empty.', ['active' => false, 'expires_at' => null]);
        }

        foreach ($items as $item) {
            if (strtolower((string)$item['product_status']) === 'inactive') {
                $this->inventory->rollBack();
                throw new BadRequestException("\"{$item['product_name']}\" is currently unavailable.", ['active' => false, 'expires_at' => null]);
            }
            $available = max(0, (int)$item['stock_quantity'] - (int)$item['reserved_quantity']);
            if ((int)$item['quantity'] > $available) {
                $this->inventory->rollBack();
                throw new BadRequestException("Only {$available} unit(s) of \"{$item['product_name']}\" are currently available.", ['active' => false, 'expires_at' => null]);
            }
        }

        $expiresAt = gmdate('Y-m-d\TH:i:s\Z', time() + $ttlMinutes * 60);
        $totalUnits = 0;
        foreach ($items as $item) {
            $qty = (int)$item['quantity'];
            $this->inventory->insertReservation($userId, (int)$item['variant_id'], $qty, $expiresAt);
            $totalUnits += $qty;
        }
        $this->inventory->commit();

        return [
            'message' => "Stock reserved for {$ttlMinutes} minutes.",
            'data' => [
                'active' => true,
                'expires_at' => $expiresAt,
                'reserved_units' => $totalUnits,
                'ttl_minutes' => $ttlMinutes,
            ],
        ];
    }

    public function releaseReservation(int $userId): array
    {
        $this->inventory->beginTransaction();
        $released = $this->inventory->releaseUserReservations($userId, 'released');
        $this->inventory->commit();
        return ['active' => false, 'released_units' => $released];
    }

    private function buildPayload(int $userId): array
    {
        $rows = $this->carts->getCartRowsForUser($userId);
        $items = [];
        $subtotal = 0.0;
        $count = 0;

        foreach ($rows as $row) {
            $price = (float)$row['price'];
            $qty = (int)$row['quantity'];
            $subtotal += $price * $qty;
            $count += $qty;
            $img = $row['color_image'] ?: $row['fallback_image'];
            $discount = computeDiscountMeta($price, $row['mrp'] !== null ? (float)$row['mrp'] : null);
            $available = max(0, (int)$row['stock_quantity'] - max(0, (int)$row['reserved_quantity'] - (int)$row['my_reserved']));

            $items[] = [
                'cart_item_id' => (int)$row['cart_item_id'],
                'variant_id' => (int)$row['variant_id'],
                'product_id' => (int)$row['product_id'],
                'sku' => $row['sku'] ?? '',
                'product_name' => $row['product_name'],
                'brand_name' => $row['brand_name'] ?? '',
                'color' => $row['color'] ?? '',
                'storage_gb' => $row['storage_gb'] !== null ? (int)$row['storage_gb'] : 0,
                'ram_gb' => $row['ram_gb'] !== null ? (int)$row['ram_gb'] : 0,
                'price' => $price,
                'mrp' => $discount['mrp'],
                'discount_percent' => $discount['discount_percent'],
                'savings' => $discount['savings'],
                'quantity' => $qty,
                'stock_quantity' => $available,
                'physical_stock' => (int)$row['stock_quantity'],
                'reserved_quantity' => (int)$row['reserved_quantity'],
                'low_stock_threshold' => (int)$row['low_stock_threshold'],
                'image_src' => resolveProductImageUrl($img),
            ];
        }

        $shippingCost = ($subtotal === 0.0 || $subtotal >= 1999) ? 0.0 : 150.0;
        return [
            'items' => $items,
            'cart_count' => $count,
            'subtotal' => $subtotal,
            'shipping_cost' => $shippingCost,
            'shipping_threshold' => 1999,
            'total' => $subtotal + $shippingCost,
        ];
    }
}
