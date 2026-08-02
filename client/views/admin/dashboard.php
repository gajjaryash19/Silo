<?php
$pageTitle = "Dashboard";
$pageName = "Dashboard";
include __DIR__ . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
try {
    $prodStmt = $db->query("SELECT COUNT(*) as total FROM products");
    $totalProducts = $prodStmt->fetch()['total'];
    $orderStmt = $db->query("SELECT COUNT(*) as total FROM orders");
    $totalOrders = $orderStmt->fetch()['total'];
    $userStmt = $db->query("SELECT COUNT(*) as total FROM users");
    $totalUsers = $userStmt->fetch()['total'];
    $brandStmt = $db->query("SELECT COUNT(*) as total FROM brands");
    $totalBrands = $brandStmt->fetch()['total'];
    $recentOrdersStmt = $db->query("
        SELECT o.*, u.full_name, u.email
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.order_date DESC
        LIMIT 5
    ");
    $recentOrders = $recentOrdersStmt->fetchAll();
} catch (PDOException $e) {
    error_log("Dashboard query error: " . $e->getMessage());
    $totalProducts = 0;
    $totalOrders = 0;
    $totalUsers = 0;
    $totalBrands = 0;
    $recentOrders = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Overview</h1>
        <p class="admin-page-desc">Welcome to your mobile store administration panel.</p>
    </div>
</div>
<div class="admin-stats-grid">
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #e8f0fe; color: #1a73e8;">
            <span class="material-symbols-rounded">inventory_2</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Products</span>
            <span class="admin-stat-value"><?php echo number_format($totalProducts); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #e6f4ea; color: #137333;">
            <span class="material-symbols-rounded">shopping_bag</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Orders</span>
            <span class="admin-stat-value"><?php echo number_format($totalOrders); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #fef7e0; color: #b06000;">
            <span class="material-symbols-rounded">group</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Users</span>
            <span class="admin-stat-value"><?php echo number_format($totalUsers); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #fce8e6; color: #c5221f;">
            <span class="material-symbols-rounded">category</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Brands</span>
            <span class="admin-stat-value"><?php echo number_format($totalBrands); ?></span>
        </div>
    </div>
</div>
<div class="admin-card">
    <div class="admin-panel-header" style="margin-bottom: 1.5rem;">
        <div>
            <h2 class="admin-card-title" style="font-size: 1.25rem; border: none; margin-bottom: 0; padding-bottom: 0;">Recent Orders</h2>
            <p class="admin-page-desc">Latest order activities on your store.</p>
        </div>
        <?php if (count($recentOrders) > 0): ?>
            <a href="orders/index.php" class="admin-btn admin-btn-secondary">
                View All Orders
                <span class="material-symbols-rounded">arrow_forward</span>
            </a>
        <?php endif; ?>
    </div>
    <?php if (count($recentOrders) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th style="width: 100px;">Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Total Amount</th>
                        <th>Status</th>
                        <th style="width: 80px; text-align: center;">Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($recentOrders as $order): ?>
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
                                <a href="orders/order-details.php?id=<?php echo $order['order_id']; ?>" class="btn-icon" title="View Order Details">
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
            <p class="admin-empty-desc">There are currently no orders placed on the store. When customers buy products, they will appear here.</p>
        </div>
    <?php endif; ?>
</div>
<?php include __DIR__ . '/includes/admin-footer.php'; ?>
