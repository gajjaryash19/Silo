<?php
$pageTitle = "Orders Management";
$pageName = "Orders";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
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

<div class="panel-header">
    <div>
        <h1 class="panel-title">Orders</h1>
        <p class="panel-desc">Manage customer orders, track payments, ship orders, and update statuses.</p>
    </div>
</div>

<div class="panel-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search orders..."
                value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>

    <?php if (count($orders) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Total Amount</th>
                        <th>Payment Method</th>
                        <th>Status</th>
                        <th style="width: 100px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($orders as $order): ?>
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
                            <td><?php echo sanitizeInput($order['payment_method']); ?></td>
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
                            <td style="text-align: center;">
                                <a href="order-details.php?id=<?php echo $order['order_id']; ?>" class="btn-icon"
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
            <p class="empty-desc">No order logs matched your query.</p>
        </div>
    <?php endif; ?>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>