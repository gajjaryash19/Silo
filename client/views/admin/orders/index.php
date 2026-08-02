<?php
$pageTitle = "Orders Management";
$pageName = "Orders";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
try {
    if ($search !== '') {
        $stmt = $db->prepare("
            SELECT o.*, u.full_name, u.email
            FROM orders o
            JOIN users u ON o.user_id = u.id
            WHERE o.order_id LIKE :search1
               OR u.full_name LIKE :search2
               OR o.status LIKE :search3
            ORDER BY o.order_date DESC
        ");
        $stmt->execute([
            'search1' => "%$search%",
            'search2' => "%$search%",
            'search3' => "%$search%"
        ]);
    } else {
        $stmt = $db->query("
            SELECT o.*, u.full_name, u.email
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.order_date DESC
        ");
    }
    $orders = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Orders query error: " . $e->getMessage());
    $orders = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Orders</h1>
        <p class="admin-page-desc">Manage customer orders, track payments, ship orders, and update statuses.</p>
    </div>
</div>
<div class="admin-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search by order ID, customer name, status..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>
    <?php if (count($orders) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th style="width: 100px;">Order ID</th>
                        <th>Customer</th>
                        <th>Date & Time</th>
                        <th>Total Amount</th>
                        <th>Payment Method</th>
                        <th>Status</th>
                        <th style="width: 90px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($orders as $order): ?>
                        <tr>
                            <td><strong>
                            <td>
                                <div style="display: flex; flex-direction: column;">
                                    <strong style="font-weight: 500;"><?php echo sanitizeInput($order['full_name']); ?></strong>
                                    <span style="font-size: 0.8rem; color: var(--text-secondary-color);"><?php echo sanitizeInput($order['email']); ?></span>
                                </div>
                            </td>
                            <td><?php echo date('M d, Y H:i', strtotime($order['order_date'])); ?></td>
                            <td style="font-weight: 600;">â‚¹<?php echo number_format($order['total_amount'], 2); ?></td>
                            <td><?php echo sanitizeInput($order['payment_method'] ?: 'COD'); ?></td>
                            <td>
                                <?php
                                $status = strtolower($order['status']);
                                $badgeClass = getStatusBadgeClass($order['status']);
                                ?>
                                <span class="admin-badge <?php echo $badgeClass; ?>">
                                    <?php echo sanitizeInput($order['status']); ?>
                                </span>
                            </td>
                            <td style="text-align: center;">
                                <a href="order-details.php?id=<?php echo $order['order_id']; ?>" class="btn-icon" title="View Order Details">
                                    <span class="material-symbols-rounded">visibility</span>
                                </a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="admin-empty-state">
            <div class="admin-empty-icon">
                <span class="material-symbols-rounded">shopping_bag</span>
            </div>
            <h3 class="admin-empty-title">No orders found</h3>
            <p class="admin-empty-desc">No customer order logs matched your query.</p>
        </div>
    <?php endif; ?>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
