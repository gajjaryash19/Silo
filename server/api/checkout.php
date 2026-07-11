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
    jsonResponse(false, 'Please sign in to place an order.', ['login_required' => true], 401);
}

// 2. Validate CSRF token
AuthMiddleware::checkCSRF();

$userId = $_SESSION['user_id'];
$shippingAddress = isset($_POST['shipping_address']) ? trim($_POST['shipping_address']) : '';
$paymentMethod = isset($_POST['payment_method']) ? trim($_POST['payment_method']) : '';

if (empty($shippingAddress)) {
    jsonResponse(false, 'Shipping address is required.', [], 400);
}

if (!in_array($paymentMethod, ['cod', 'card', 'upi'])) {
    jsonResponse(false, 'Please select a valid payment method.', [], 400);
}

// Simple credit card validation
if ($paymentMethod === 'card') {
    $cardNumber = isset($_POST['card_number']) ? preg_replace('/\s+/', '', $_POST['card_number']) : '';
    $cardExpiry = isset($_POST['card_expiry']) ? trim($_POST['card_expiry']) : '';
    $cardCvv = isset($_POST['card_cvv']) ? trim($_POST['card_cvv']) : '';

    if (empty($cardNumber) || strlen($cardNumber) < 13 || strlen($cardNumber) > 19 || !ctype_digit($cardNumber)) {
        jsonResponse(false, 'Invalid card number format.', [], 400);
    }
    if (empty($cardExpiry) || !preg_match('/^(0[1-9]|1[0-2])\/[0-9]{2}$/', $cardExpiry)) {
        jsonResponse(false, 'Invalid card expiry format. Use MM/YY.', [], 400);
    }
    if (empty($cardCvv) || strlen($cardCvv) < 3 || strlen($cardCvv) > 4 || !ctype_digit($cardCvv)) {
        jsonResponse(false, 'Invalid CVV format.', [], 400);
    }
}

// Simple UPI validation
if ($paymentMethod === 'upi') {
    $upiId = isset($_POST['upi_id']) ? trim($_POST['upi_id']) : '';
    if (empty($upiId) || strpos($upiId, '@') === false) {
        jsonResponse(false, 'Invalid UPI ID format. E.g. name@bank', [], 400);
    }
}

try {
    $db = getDatabaseConnection();
    $db->beginTransaction();

    // Ensure payment method options exist
    $db->exec("INSERT IGNORE INTO payment_methods (payment_method_id, method_name) VALUES 
        (1, 'Cash On Delivery'),
        (2, 'Credit Card'),
        (3, 'UPI')
    ");

    // Fetch user's cart items with stock info
    $cartStmt = $db->prepare("
        SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.price, pv.stock_quantity, p.product_name 
        FROM cart c
        INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE c.user_id = :user_id
    ");
    $cartStmt->execute(['user_id' => $userId]);
    $cartItems = $cartStmt->fetchAll();

    if (count($cartItems) === 0) {
        $db->rollBack();
        jsonResponse(false, 'Your cart is empty.', [], 400);
    }

    // Verify stock availability and calculate subtotal
    $subtotal = 0;
    foreach ($cartItems as $item) {
        $qtyOrdered = (int) $item['quantity'];
        $stockAvailable = (int) $item['stock_quantity'];

        if ($qtyOrdered > $stockAvailable) {
            $db->rollBack();
            jsonResponse(false, "Stock check failed: \"{$item['product_name']}\" only has $stockAvailable items left in stock. Please edit your cart and try again.", [], 400);
        }

        $subtotal += $item['price'] * $qtyOrdered;
    }

    // Apply shipping charge rules
    $shippingThreshold = 1999;
    $shippingCost = ($subtotal >= $shippingThreshold) ? 0 : 150;
    $grandTotal = $subtotal + $shippingCost;

    // 1. Insert order
    $orderStmt = $db->prepare("
        INSERT INTO orders (user_id, total_amount, status, shipping_address, payment_method) 
        VALUES (:user_id, :total, 'Pending', :address, :method)
    ");

    // Friendly payment name for order display
    $paymentLabel = 'cod';
    if ($paymentMethod === 'card')
        $paymentLabel = 'card';
    if ($paymentMethod === 'upi')
        $paymentLabel = 'upi';

    $orderStmt->execute([
        'user_id' => $userId,
        'total' => $grandTotal,
        'address' => $shippingAddress,
        'method' => $paymentLabel
    ]);
    $orderId = $db->lastInsertId();

    // 2. Insert items and decrement stock
    $itemInsStmt = $db->prepare("
        INSERT INTO order_items (order_id, variant_id, quantity, price_per_item) 
        VALUES (:order_id, :variant_id, :qty, :price)
    ");
    $stockDecStmt = $db->prepare("
        UPDATE product_variants 
        SET stock_quantity = stock_quantity - :qty 
        WHERE variant_id = :variant_id
    ");

    foreach ($cartItems as $item) {
        // Insert order item
        $itemInsStmt->execute([
            'order_id' => $orderId,
            'variant_id' => $item['variant_id'],
            'qty' => $item['quantity'],
            'price' => $item['price']
        ]);

        // Decrement stock
        $stockDecStmt->execute([
            'qty' => $item['quantity'],
            'variant_id' => $item['variant_id']
        ]);
    }

    // 3. Log payment status
    $paymentMethodId = 1; // COD
    $paymentStatus = 'Pending';

    if ($paymentMethod === 'card') {
        $paymentMethodId = 2;
        $paymentStatus = 'Completed';
    } elseif ($paymentMethod === 'upi') {
        $paymentMethodId = 3;
        $paymentStatus = 'Completed';
    }

    $paymentStmt = $db->prepare("
        INSERT INTO payments (order_id, payment_method_id, amount, payment_status) 
        VALUES (:order_id, :method_id, :amount, :payment_status)
    ");
    $paymentStmt->execute([
        'order_id' => $orderId,
        'method_id' => $paymentMethodId,
        'amount' => $grandTotal,
        'payment_status' => $paymentStatus
    ]);

    // Update order status if payment completed successfully
    if ($paymentStatus === 'Completed') {
        $upOrderStmt = $db->prepare("UPDATE orders SET status = 'Processing' WHERE order_id = :id");
        $upOrderStmt->execute(['id' => $orderId]);
    }

    // 4. Clear user's cart
    $clearStmt = $db->prepare("DELETE FROM cart WHERE user_id = :user_id");
    $clearStmt->execute(['user_id' => $userId]);

    $db->commit();

    jsonResponse(true, 'Order placed successfully!', ['order_id' => $orderId]);

} catch (PDOException $e) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log("Checkout transaction DB error: " . $e->getMessage());
    jsonResponse(false, 'Failed to place order. A database transaction error occurred. Please try again.', [], 500);
}
