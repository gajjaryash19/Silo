<?php
$pageTitle = "Dashboard";
$pageName = "Dashboard";
include __DIR__ . '/includes/admin-header.php';

require_once dirname(__DIR__, 2) . '/server/config/database.php';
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

<div class="panel-header">
    <div>
        <h1 class="panel-title">Overview</h1>
        <p class="panel-desc">Welcome to your mobile store administration panel.</p>
    </div>
</div>

<div class="stats-grid">
    <div class="stat-card">
        <div class="stat-icon">
            <span class="material-symbols-rounded">inventory_2</span>
        </div>
        <div class="stat-info">
            <span class="stat-label">Products</span>
            <span class="stat-value"><?php echo number_format($totalProducts); ?></span>
        </div>
    </div>

    <div class="stat-card">
        <div class="stat-icon" style="background-color: #e6f4ea; color: #137333;">
            <span class="material-symbols-rounded">shopping_bag</span>
        </div>
        <div class="stat-info">
            <span class="stat-label">Orders</span>
            <span class="stat-value"><?php echo number_format($totalOrders); ?></span>
        </div>
    </div>

    <div class="stat-card">
        <div class="stat-icon" style="background-color: #fef7e0; color: #b06000;">
            <span class="material-symbols-rounded">group</span>
        </div>
        <div class="stat-info">
            <span class="stat-label">Users</span>
            <span class="stat-value"><?php echo number_format($totalUsers); ?></span>
        </div>
    </div>

    <div class="stat-card">
        <div class="stat-icon" style="background-color: #fce8e6; color: #c5221f;">
            <span class="material-symbols-rounded">category</span>
        </div>
        <div class="stat-info">
            <span class="stat-label">Brands</span>
            <span class="stat-value"><?php echo number_format($totalBrands); ?></span>
        </div>
    </div>
</div>

<div class="panel-card">
    <div class="panel-header" style="margin-bottom: 1.5rem;">
        <div>
            <h2 class="panel-title" style="font-size: 1.35rem;">Recent Orders</h2>
            <p class="panel-desc">Latest order activities on your store.</p>
        </div>
        <?php if (count($recentOrders) > 0): ?>
            <a href="orders.php" class="btn-pill btn-secondary">
                View All Orders
                <span class="material-symbols-rounded">arrow_forward</span>
            </a>
        <?php endif; ?>
    </div>

    <?php if (count($recentOrders) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Total Amount</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($recentOrders as $order): ?>
                        <tr>
                            <td>#<?php echo sanitizeInput($order['order_id']); ?></td>
                            <td>
                                <div style="display: flex; flex-direction: column;">
                                    <span style="font-weight: 500;"><?php echo sanitizeInput($order['full_name']); ?></span>
                                    <span
                                        style="font-size: 0.8rem; color: var(--text-secondary-color);"><?php echo sanitizeInput($order['email']); ?></span>
                                </div>
                            </td>
                            <td><?php echo date('M d, Y H:i', strtotime($order['order_date'])); ?></td>
                            <td style="font-weight: 500;">₹<?php echo number_format($order['total_amount'], 2); ?></td>
                            <td>
                                <?php
                                $status = strtolower($order['status']);
                                $badgeClass = 'badge-info';
                                if ($status === 'delivered' || $status === 'approved' || $status === 'accepted' || $status === 'completed') {
                                    $badgeClass = 'badge-success';
                                } elseif ($status === 'pending') {
                                    $badgeClass = 'badge-warning';
                                } elseif ($status === 'declined' || $status === 'cancelled' || $status === 'rejected') {
                                    $badgeClass = 'badge-error';
                                }
                                ?>
                                <span class="badge <?php echo $badgeClass; ?>">
                                    <?php echo sanitizeInput($order['status']); ?>
                                </span>
                            </td>
                            <td>
                                <a href="orders/order-details.php?id=<?php echo $order['order_id']; ?>" class="btn-icon"
                                    title="View Details">
                                    <span class="material-symbols-rounded">visibility</span>
                                </a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="empty-state">
            <div class="empty-icon">
                <span class="material-symbols-rounded">shopping_bag</span>
            </div>
            <h3 class="empty-title">No orders found</h3>
            <p class="empty-desc">There are currently no orders placed on the store. When customers buy products, they will
                appear here.</p>
        </div>
    <?php endif; ?>
</div>

<?php include __DIR__ . '/includes/admin-footer.php'; ?>