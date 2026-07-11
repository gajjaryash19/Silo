<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

// Start secure session to access $_SESSION
secureSessionStart();

// 1. Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    jsonResponse(false, 'Please sign in to add items to your cart.', ['login_required' => true], 401);
}

// 2. Validate CSRF token
AuthMiddleware::checkCSRF();

$userId = $_SESSION['user_id'];
$action = isset($_POST['action']) ? trim($_POST['action']) : '';

try {
    $db = getDatabaseConnection();

    if ($action === 'add') {
        $variantId = isset($_POST['variant_id']) ? (int)$_POST['variant_id'] : 0;
        $quantity = isset($_POST['quantity']) ? (int)$_POST['quantity'] : 1;

        if ($variantId <= 0 || $quantity <= 0) {
            jsonResponse(false, 'Invalid item configurations or quantity.', [], 400);
        }

        // Check if variant exists and verify stock
        $varStmt = $db->prepare("SELECT stock_quantity, price FROM product_variants WHERE variant_id = :id");
        $varStmt->execute(['id' => $variantId]);
        $variant = $varStmt->fetch();

        if (!$variant) {
            jsonResponse(false, 'Selected product configuration is unavailable.', [], 404);
        }

        $stockAvailable = (int)$variant['stock_quantity'];

        // Check if item is already in the cart
        $checkStmt = $db->prepare("SELECT cart_item_id, quantity FROM cart WHERE user_id = :user_id AND variant_id = :variant_id");
        $checkStmt->execute([
            'user_id' => $userId,
            'variant_id' => $variantId
        ]);
        $cartItem = $checkStmt->fetch();

        if ($cartItem) {
            $newQuantity = $cartItem['quantity'] + $quantity;
            if ($newQuantity > $stockAvailable) {
                jsonResponse(false, "Cannot add more items. Only $stockAvailable items in stock total.", [], 400);
            }

            // Update quantity
            $upStmt = $db->prepare("UPDATE cart SET quantity = :qty WHERE cart_item_id = :id");
            $upStmt->execute([
                'qty' => $newQuantity,
                'id' => $cartItem['cart_item_id']
            ]);
        } else {
            if ($quantity > $stockAvailable) {
                jsonResponse(false, "Cannot add items. Only $stockAvailable items in stock.", [], 400);
            }

            // Insert new item
            $insStmt = $db->prepare("INSERT INTO cart (user_id, variant_id, quantity) VALUES (:user_id, :variant_id, :quantity)");
            $insStmt->execute([
                'user_id' => $userId,
                'variant_id' => $variantId,
                'quantity' => $quantity
            ]);
        }

        jsonResponse(true, 'Product added to cart successfully!');

    } elseif ($action === 'update') {
        $cartItemId = isset($_POST['cart_item_id']) ? (int)$_POST['cart_item_id'] : 0;
        $quantity = isset($_POST['quantity']) ? (int)$_POST['quantity'] : 0;

        if ($cartItemId <= 0 || $quantity < 0) {
            jsonResponse(false, 'Invalid update parameters.', [], 400);
        }

        // Check if cart item belongs to user
        $checkStmt = $db->prepare("
            SELECT c.cart_item_id, c.variant_id, pv.stock_quantity 
            FROM cart c
            INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
            WHERE c.cart_item_id = :id AND c.user_id = :user_id
        ");
        $checkStmt->execute([
            'id' => $cartItemId,
            'user_id' => $userId
        ]);
        $cartItem = $checkStmt->fetch();

        if (!$cartItem) {
            jsonResponse(false, 'Cart item not found or unauthorized access.', [], 404);
        }

        if ($quantity === 0) {
            // Remove item if quantity set to 0
            $delStmt = $db->prepare("DELETE FROM cart WHERE cart_item_id = :id");
            $delStmt->execute(['id' => $cartItemId]);
            jsonResponse(true, 'Item removed from cart.', ['removed' => true]);
        } else {
            $stockAvailable = (int)$cartItem['stock_quantity'];
            if ($quantity > $stockAvailable) {
                jsonResponse(false, "Cannot update. Only $stockAvailable items in stock.", [], 400);
            }

            // Update quantity
            $upStmt = $db->prepare("UPDATE cart SET quantity = :qty WHERE cart_item_id = :id");
            $upStmt->execute([
                'qty' => $quantity,
                'id' => $cartItemId
            ]);

            jsonResponse(true, 'Cart quantity updated successfully!', ['removed' => false]);
        }

    } elseif ($action === 'remove') {
        $cartItemId = isset($_POST['cart_item_id']) ? (int)$_POST['cart_item_id'] : 0;

        if ($cartItemId <= 0) {
            jsonResponse(false, 'Invalid item references.', [], 400);
        }

        // Delete from cart ensuring user ownership
        $delStmt = $db->prepare("DELETE FROM cart WHERE cart_item_id = :id AND user_id = :user_id");
        $delStmt->execute([
            'id' => $cartItemId,
            'user_id' => $userId
        ]);

        if ($delStmt->rowCount() > 0) {
            jsonResponse(true, 'Item removed from cart.');
        } else {
            jsonResponse(false, 'Item not found or unauthorized access.', [], 404);
        }

    } else {
        jsonResponse(false, 'Invalid action specified.', [], 400);
    }

} catch (PDOException $e) {
    error_log("Cart API error: " . $e->getMessage());
    jsonResponse(false, 'A database error occurred. Please try again.', [], 500);
}
