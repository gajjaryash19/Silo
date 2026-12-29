<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

function fetchCartPayload(PDO $db, int $userId): array
{
    $stmt = $db->prepare('
        SELECT c.cart_item_id, c.quantity, c.variant_id,
               pv.color, pv.storage_gb, pv.ram_gb, pv.price, pv.stock_quantity,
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
    $stmt->execute(['uid' => $userId]);
    $rows = $stmt->fetchAll();

    $items = [];
    $subtotal = 0.0;
    $count = 0;
    foreach ($rows as $row) {
        $price = (float)$row['price'];
        $qty = (int)$row['quantity'];
        $subtotal += $price * $qty;
        $count += $qty;
        $img = $row['color_image'] ?: $row['fallback_image'];
        $items[] = [
            'cart_item_id' => (int)$row['cart_item_id'],
            'variant_id' => (int)$row['variant_id'],
            'product_id' => (int)$row['product_id'],
            'product_name' => $row['product_name'],
            'brand_name' => $row['brand_name'] ?? '',
            'color' => $row['color'] ?? '',
            'storage_gb' => $row['storage_gb'] !== null ? (int)$row['storage_gb'] : 0,
            'ram_gb' => $row['ram_gb'] !== null ? (int)$row['ram_gb'] : 0,
            'price' => $price,
            'quantity' => $qty,
            'stock_quantity' => (int)$row['stock_quantity'],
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

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        jsonResponse(true, 'Cart loaded.', fetchCartPayload($db, $userId));
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'add') {
        $variantId = (int)($data['variant_id'] ?? 0);
        $quantity = (int)($data['quantity'] ?? 1);
        if ($variantId <= 0 || $quantity <= 0) {
            jsonResponse(false, 'Invalid item configuration or quantity.', [], 400);
        }

        $vStmt = $db->prepare('SELECT stock_quantity FROM product_variants WHERE variant_id = :id');
        $vStmt->execute(['id' => $variantId]);
        $variant = $vStmt->fetch();
        if (!$variant) {
            jsonResponse(false, 'Selected product variant is unavailable.', [], 404);
        }
        $stock = (int)$variant['stock_quantity'];

        $check = $db->prepare('SELECT cart_item_id, quantity FROM cart WHERE user_id = :uid AND variant_id = :vid');
        $check->execute(['uid' => $userId, 'vid' => $variantId]);
        $existing = $check->fetch();

        if ($existing) {
            $newQty = (int)$existing['quantity'] + $quantity;
            if ($newQty > $stock) {
                jsonResponse(false, "Only {$stock} items available in stock.", [], 400);
            }
            $db->prepare('UPDATE cart SET quantity = :qty WHERE cart_item_id = :id')->execute([
                'qty' => $newQty,
                'id' => (int)$existing['cart_item_id'],
            ]);
        } else {
            if ($quantity > $stock) {
                jsonResponse(false, "Only {$stock} items available in stock.", [], 400);
            }
            $db->prepare('INSERT INTO cart (user_id, variant_id, quantity) VALUES (:uid, :vid, :qty)')->execute([
                'uid' => $userId,
                'vid' => $variantId,
                'qty' => $quantity,
            ]);
        }
        jsonResponse(true, 'Product added to cart!', fetchCartPayload($db, $userId));
    }

    if ($action === 'update') {
        $cartItemId = (int)($data['cart_item_id'] ?? 0);
        $quantity = (int)($data['quantity'] ?? 0);
        if ($cartItemId <= 0 || $quantity < 0) {
            jsonResponse(false, 'Invalid update parameters.', [], 400);
        }

        $check = $db->prepare('
            SELECT c.cart_item_id, pv.stock_quantity
            FROM cart c
            INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
            WHERE c.cart_item_id = :id AND c.user_id = :uid
        ');
        $check->execute(['id' => $cartItemId, 'uid' => $userId]);
        $item = $check->fetch();
        if (!$item) {
            jsonResponse(false, 'Cart item not found.', [], 404);
        }

        if ($quantity === 0) {
            $db->prepare('DELETE FROM cart WHERE cart_item_id = :id')->execute(['id' => $cartItemId]);
            jsonResponse(true, 'Item removed from cart.', array_merge(['removed' => true], fetchCartPayload($db, $userId)));
        }

        $stock = (int)$item['stock_quantity'];
        if ($quantity > $stock) {
            jsonResponse(false, "Only {$stock} items available in stock.", [], 400);
        }
        $db->prepare('UPDATE cart SET quantity = :qty WHERE cart_item_id = :id')->execute([
            'qty' => $quantity,
            'id' => $cartItemId,
        ]);
        jsonResponse(true, 'Quantity updated.', array_merge(['removed' => false], fetchCartPayload($db, $userId)));
    }

    if ($action === 'remove') {
        $cartItemId = (int)($data['cart_item_id'] ?? 0);
        if ($cartItemId <= 0) {
            jsonResponse(false, 'Invalid cart item reference.', [], 400);
        }
        $db->prepare('DELETE FROM cart WHERE cart_item_id = :id AND user_id = :uid')->execute([
            'id' => $cartItemId,
            'uid' => $userId,
        ]);
        jsonResponse(true, 'Item removed from cart.', fetchCartPayload($db, $userId));
    }

    if ($action === 'clear') {
        $db->prepare('DELETE FROM cart WHERE user_id = :uid')->execute(['uid' => $userId]);
        jsonResponse(true, 'Cart cleared.', fetchCartPayload($db, $userId));
    }

    jsonResponse(false, 'Invalid action specified.', [], 400);
} catch (PDOException $e) {
    error_log('Cart API error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while updating cart.', [], 500);
}
