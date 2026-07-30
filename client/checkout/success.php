<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

AuthMiddleware::requireAuth(false);

$pageTitle = "Order Success - The Mobile Store";
include __DIR__ . '/../includes/header.php';

$userId = $_SESSION['user_id'];
$orderId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

$order = null;
if ($orderId > 0) {
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("
            SELECT order_id, total_amount, order_date, shipping_address, payment_method, status 
            FROM orders 
            WHERE order_id = :id AND user_id = :user_id
        ");
        $stmt->execute([
            'id' => $orderId,
            'user_id' => $userId
        ]);
        $order = $stmt->fetch();
    } catch (PDOException $e) {
        error_log("Order success load DB error: " . $e->getMessage());
    }
}

if (!$order) {
    
    header("Location: index.php");
    exit;
}

$estDelivery = date('M d, Y', strtotime($order['order_date'] . ' + 4 days'));
?>

<main class="success-container">
    <div class="success-card">
        <div class="success-icon-wrapper">
            <span class="material-symbols-rounded">task_alt</span>
        </div>
        
        <h1 class="success-title">Order Placed Successfully!</h1>
        <p class="success-subtitle">Thank you for your purchase. We are prepping your device for shipment.</p>

        <div class="receipt-table">
            <div class="receipt-header">Order Details</div>
            
            <div class="receipt-row">
                <span>Order ID</span>
                <strong>#<?php echo $order['order_id']; ?></strong>
            </div>

            <div class="receipt-row">
                <span>Order Date</span>
                <span><?php echo date('M d, Y h:i A', strtotime($order['order_date'])); ?></span>
            </div>

            <div class="receipt-row">
                <span>Payment Method</span>
                <span style="text-transform: uppercase;">
                    <?php 
                    if ($order['payment_method'] === 'cod') echo 'Cash On Delivery';
                    elseif ($order['payment_method'] === 'card') echo 'Credit/Debit Card';
                    else echo htmlspecialchars($order['payment_method']);
                    ?>
                </span>
            </div>

            <div class="receipt-row">
                <span>Shipping Address</span>
                <span style="max-width: 250px; text-align: right; font-size: 0.9rem; line-height: 1.4;">
                    <?php echo sanitizeInput($order['shipping_address']); ?>
                </span>
            </div>

            <div class="receipt-row total-price">
                <span>Total Amount Paid</span>
                <span>₹<?php echo number_format($order['total_amount'], 2); ?></span>
            </div>
        </div>

        <div class="delivery-estimate-card">
            <span class="material-symbols-rounded icon">local_shipping</span>
            <div>
                <p>Estimated Delivery: <strong><?php echo $estDelivery; ?></strong></p>
                <p class="delivery-tracking-note">A tracking link will be sent to your email address once shipped.</p>
            </div>
        </div>

        <div class="success-actions-row">
            <a href="invoice.php?id=<?php echo $order['order_id']; ?>" target="_blank" class="btn-success btn-success-secondary">
                <span class="material-symbols-rounded">receipt_long</span> View Invoice
            </a>
            <a href="../user/profile.php" class="btn-success btn-success-primary">
                <span class="material-symbols-rounded">local_mall</span> Track Orders
            </a>
            <a href="../products/index.php" class="btn-success btn-success-secondary">
                Continue Shopping
            </a>
        </div>
    </div>
</main>

<?php include __DIR__ . '/../includes/footer.php'; ?>