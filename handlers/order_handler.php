<?php
session_start();
require_once '../includes/config.php';

// Check if the form was submitted
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../products/checkout.php');
    exit();
}

// --- CSRF validation for all POST requests ---
verify_csrf_request();

// --- ADMIN ORDER STATUS UPDATE HANDLING ---
if (isset($_POST['action']) && isset($_POST['order_id']) && !isset($_POST['shipping_address'])) {
    // Security check - only admins can update order status
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['is_admin']) || !$_SESSION['is_admin']) {
        $_SESSION['error_message'] = "Unauthorized access.";
        header('Location: ../user/login.php');
        exit();
    }

    $order_id = (int)$_POST['order_id'];
    $action = $_POST['action'];

    // Validate allowed status transitions
    $allowed_actions = ['Approved', 'Declined', 'Shipped', 'Delivered'];
    if (!in_array($action, $allowed_actions)) {
        $_SESSION['error_message'] = "Invalid action.";
        header('Location: ../admin/orders.php');
        exit();
    }

    try {
        // Update order status
        $update_stmt = $conn->prepare("UPDATE orders SET status = ? WHERE order_id = ?");
        $update_stmt->bind_param("si", $action, $order_id);

        if (!$update_stmt->execute()) {
            throw new Exception("Failed to update order status: " . $update_stmt->error);
        }

        $update_stmt->close();

        $_SESSION['success_message'] = "Order #" . $order_id . " status updated to " . $action . ".";
        header('Location: ../admin/orders.php');
        exit();
    } catch (Exception $e) {
        $_SESSION['error_message'] = "An error occurred: " . $e->getMessage();
        header('Location: ../admin/orders.php');
        exit();
    }
}

// --- CUSTOMER ORDER CREATION HANDLING ---
// Redirect user if not logged in
if (!isset($_SESSION['user_id'])) {
    $_SESSION['error_message'] = "You must be logged in to place an order.";
    header('Location: ../user/login.php');
    exit();
}

$user_id = $_SESSION['user_id'];
$shipping_address = isset($_POST['shipping_address']) ? trim($_POST['shipping_address']) : '';
$payment_method = isset($_POST['payment_method']) ? trim($_POST['payment_method']) : '';

// Validation of Shipping Address
if (empty($shipping_address) || strlen($shipping_address) < 10 || strlen($shipping_address) > 500) {
    $_SESSION['error_message'] = "Please provide a valid shipping address (10 to 500 characters).";
    header('Location: ../products/checkout.php');
    exit();
}

// Validation of Payment Method (COD only)
$allowed_payment_methods = ['COD'];
if (!in_array($payment_method, $allowed_payment_methods)) {
    $_SESSION['error_message'] = "Invalid payment method selected.";
    header('Location: ../products/checkout.php');
    exit();
}

$conn->begin_transaction();

try {
    $order_items = [];
    $total_amount = 0;
    $is_buy_now = isset($_POST['buy_now_variant_id']) && isset($_POST['buy_now_quantity']);

    if ($is_buy_now) {
        // Handle "Buy Now" Order
        $variant_id = (int)$_POST['buy_now_variant_id'];
        $quantity = (int)$_POST['buy_now_quantity'];

        if ($quantity <= 0 || $quantity > 5) {
            throw new Exception("Invalid quantity specified (must be between 1 and 5).");
        }

        // Query variant price & stock
        $stmt = $conn->prepare("SELECT price, stock_quantity FROM product_variants WHERE variant_id = ?");
        $stmt->bind_param("i", $variant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $variant = $result->fetch_assoc();
        $stmt->close();

        if (!$variant) {
            throw new Exception("Invalid product variant specified.");
        }

        if ($variant['stock_quantity'] < $quantity) {
            throw new Exception("Insufficient stock available for this item (only " . $variant['stock_quantity'] . " left).");
        }

        $total_amount = $variant['price'] * $quantity;
        $order_items[] = [
            'variant_id' => $variant_id,
            'quantity' => $quantity,
            'price' => $variant['price']
        ];
    } else {
        // Handle Cart Checkout
        $cart_stmt = $conn->prepare("
            SELECT c.variant_id, c.quantity, pv.price, pv.stock_quantity, p.product_name 
            FROM cart c
            JOIN product_variants pv ON c.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            WHERE c.user_id = ?
        ");
        $cart_stmt->bind_param("i", $user_id);
        $cart_stmt->execute();
        $cart_items_result = $cart_stmt->get_result();

        if ($cart_items_result->num_rows === 0) {
            $cart_stmt->close();
            throw new Exception("Your cart is empty.");
        }

        while ($item = $cart_items_result->fetch_assoc()) {
            if ($item['stock_quantity'] < $item['quantity']) {
                $cart_stmt->close();
                throw new Exception("Insufficient stock for " . $item['product_name'] . " (only " . $item['stock_quantity'] . " left).");
            }
            $total_amount += $item['price'] * $item['quantity'];
            $order_items[] = [
                'variant_id' => $item['variant_id'],
                'quantity' => $item['quantity'],
                'price' => $item['price']
            ];
        }
        $cart_stmt->close();
    }

    // --- Create the Order (Using YOUR column names) ---
    $order_stmt = $conn->prepare("
        INSERT INTO orders (user_id, total_amount, shipping_address, payment_method, status) 
        VALUES (?, ?, ?, ?, 'Pending')
    ");
    $order_stmt->bind_param("idss", $user_id, $total_amount, $shipping_address, $payment_method);
    if (!$order_stmt->execute()) {
        throw new Exception("Failed to create order: " . $order_stmt->error);
    }
    $order_id = $order_stmt->insert_id;
    $order_stmt->close();

    // --- Insert Order Items & Decrement Stock ---
    $order_item_stmt = $conn->prepare("
        INSERT INTO order_items (order_id, variant_id, quantity, price_per_item) 
        VALUES (?, ?, ?, ?)
    ");
    $deduct_stmt = $conn->prepare("
        UPDATE product_variants 
        SET stock_quantity = stock_quantity - ? 
        WHERE variant_id = ?
    ");

    foreach ($order_items as $item) {
        // Insert order item record
        $order_item_stmt->bind_param("iiid", $order_id, $item['variant_id'], $item['quantity'], $item['price']);
        if (!$order_item_stmt->execute()) {
            throw new Exception("Failed to save order items: " . $order_item_stmt->error);
        }

        // Deduct variant stock
        $deduct_stmt->bind_param("ii", $item['quantity'], $item['variant_id']);
        if (!$deduct_stmt->execute()) {
            throw new Exception("Failed to update stock quantity.");
        }
    }
    $order_item_stmt->close();
    $deduct_stmt->close();

    // --- Insert Payment Record ---
    // Cash on Delivery method maps to ID 1 in payment_methods
    $payment_method_id = 1;
    $pay_stmt = $conn->prepare("
        INSERT INTO payments (order_id, payment_method_id, amount, payment_status) 
        VALUES (?, ?, ?, 'Pending')
    ");
    $pay_stmt->bind_param("iid", $order_id, $payment_method_id, $total_amount);
    if (!$pay_stmt->execute()) {
        throw new Exception("Failed to save payment record: " . $pay_stmt->error);
    }
    $pay_stmt->close();

    // Clear the Cart if it wasn't a "Buy Now" order
    if (!$is_buy_now) {
        $clear_cart_stmt = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
        $clear_cart_stmt->bind_param("i", $user_id);
        $clear_cart_stmt->execute();
        $clear_cart_stmt->close();
    }

    // Commit Transaction
    $conn->commit();

    // Redirect to Success Page
    header("Location: ../products/order.php?order_id=" . $order_id);
    exit();
} catch (Exception $e) {
    // Rollback on Error
    if ($conn->inTransaction()) {
        $conn->rollback();
    }
    $_SESSION['error_message'] = "An error occurred: " . $e->getMessage();
    header('Location: ../products/checkout.php');
    exit();
}
