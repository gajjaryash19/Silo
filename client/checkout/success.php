<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

// Force authentication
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
    // If invalid order or unauthorized access, redirect home
    header("Location: index.php");
    exit;
}

// Est delivery date is 3-5 days from order date
$estDelivery = date('M d, Y', strtotime($order['order_date'] . ' + 4 days'));
?>

<style>
.success-container {
    max-width: 680px;
    margin: 4rem auto;
    padding: 0 1.5rem;
    text-align: center;
}

.success-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 24px;
    padding: 3rem 2rem;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.03);
}

.success-icon-wrapper {
    width: 80px;
    height: 80px;
    background: #d1fae5;
    color: #10b981;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 1.5rem auto;
    animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes scaleIn {
    0% { transform: scale(0); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
}

.success-icon-wrapper span {
    font-size: 3.5rem;
}

.success-title {
    font-size: 2rem;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 0.5rem;
    letter-spacing: -0.02em;
}

.success-subtitle {
    font-size: 1.05rem;
    color: #64748b;
    margin-bottom: 2.5rem;
}

/* Receipt Details */
.receipt-table {
    background: #f8fafc;
    border: 1px dashed #cbd5e1;
    border-radius: 16px;
    padding: 1.5rem;
    text-align: left;
    margin-bottom: 2.5rem;
}

.receipt-header {
    font-size: 1.1rem;
    font-weight: 700;
    color: #0f172a;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 0.75rem;
    margin-bottom: 1rem;
}

.receipt-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.95rem;
    color: #475569;
    margin-bottom: 0.75rem;
}

.receipt-row:last-child {
    margin-bottom: 0;
}

.receipt-row.total-price {
    font-size: 1.15rem;
    font-weight: 700;
    color: #0f172a;
    border-top: 1px dashed #cbd5e1;
    padding-top: 0.75rem;
    margin-top: 0.75rem;
}

.receipt-row.total-price span:last-child {
    color: #1a73e8;
}

.delivery-estimate-card {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 12px;
    padding: 1rem;
    margin-bottom: 2.5rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    text-align: left;
}

.delivery-estimate-card span.icon {
    font-size: 2.25rem;
    color: #1a73e8;
}

.delivery-estimate-card div p {
    margin: 0;
    font-size: 0.95rem;
    color: #1e3a8a;
    line-height: 1.4;
}

/* CTA buttons */
.success-actions-row {
    display: flex;
    justify-content: center;
    gap: 1.25rem;
}

.btn-success {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border-radius: 24px;
    padding: 0.85rem 1.75rem;
    font-size: 0.95rem;
    font-weight: 600;
    text-decoration: none;
    transition: background 0.2s ease, transform 0.15s ease;
    cursor: pointer;
}

.btn-success-primary {
    background: #1a73e8;
    color: #ffffff;
    border: none;
    box-shadow: 0 4px 12px rgba(26, 115, 232, 0.2);
}

.btn-success-primary:hover {
    background: #1557b0;
    transform: translateY(-1px);
}

.btn-success-secondary {
    background: #f1f5f9;
    color: #475569;
    border: 1px solid #e2e8f0;
}

.btn-success-secondary:hover {
    background: #e2e8f0;
    color: #0f172a;
}
</style>

<main class="success-container">
    <div class="success-card">
        <div class="success-icon-wrapper">
            <span class="material-symbols-rounded">task_alt</span>
        </div>
        
        <h1 class="success-title">Order Placed Successfully!</h1>
        <p class="success-subtitle">Thank you for your purchase. We are prepping your device for shipment.</p>

        <!-- Receipt Table -->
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

        <!-- Delivery Estimate Card -->
        <div class="delivery-estimate-card">
            <span class="material-symbols-rounded icon">local_shipping</span>
            <div>
                <p>Estimated Delivery: <strong><?php echo $estDelivery; ?></strong></p>
                <p style="font-size: 0.85rem; color: #3b82f6; opacity: 0.9;">A tracking link will be sent to your email address once shipped.</p>
            </div>
        </div>

        <!-- CTA Buttons -->
        <div class="success-actions-row">
            <a href="invoice.php?id=<?php echo $order['order_id']; ?>" target="_blank" class="btn-success btn-success-secondary">
                <span class="material-symbols-rounded">receipt_long</span> View Invoice
            </a>
            <a href="user/profile.php" class="btn-success btn-success-primary">
                <span class="material-symbols-rounded">local_mall</span> Track Orders
            </a>
            <a href="../products/index.php" class="btn-success btn-success-secondary">
                Continue Shopping
            </a>
        </div>
    </div>
</main>

<?php include __DIR__ . '/../includes/footer.php'; ?>
