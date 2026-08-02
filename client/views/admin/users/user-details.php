<?php
$pageTitle = "User Details";
$pageName = "Users";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$userId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($userId <= 0) {
    header("Location: index.php");
    exit;
}
try {
    $userStmt = $db->prepare("SELECT * FROM users WHERE id = :id");
    $userStmt->execute(['id' => $userId]);
    $user = $userStmt->fetch();
    if (!$user) {
        header("Location: index.php");
        exit;
    }
    $statsStmt = $db->prepare("
        SELECT
            COUNT(*) as total_orders,
            COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Rejected') THEN total_amount ELSE 0 END), 0) as total_spent
        FROM orders
        WHERE user_id = :id
    ");
    $statsStmt->execute(['id' => $userId]);
    $userStats = $statsStmt->fetch();
    $wishlistCountStmt = $db->prepare("SELECT COUNT(*) as cnt FROM wishlist WHERE user_id = :id");
    $wishlistCountStmt->execute(['id' => $userId]);
    $wishlistCount = (int)$wishlistCountStmt->fetch()['cnt'];
    $reviewsCountStmt = $db->prepare("SELECT COUNT(*) as cnt FROM reviews WHERE user_id = :id");
    $reviewsCountStmt->execute(['id' => $userId]);
    $reviewsCount = (int)$reviewsCountStmt->fetch()['cnt'];
    $ordersStmt = $db->prepare("
        SELECT * FROM orders
        WHERE user_id = :id
        ORDER BY order_date DESC
        LIMIT 20
    ");
    $ordersStmt->execute(['id' => $userId]);
    $userOrders = $ordersStmt->fetchAll();
    $reviewsStmt = $db->prepare("
        SELECT r.*, p.product_name
        FROM reviews r
        JOIN products p ON r.product_id = p.product_id
        WHERE r.user_id = :id
        ORDER BY r.created_at DESC
        LIMIT 20
    ");
    $reviewsStmt->execute(['id' => $userId]);
    $userReviews = $reviewsStmt->fetchAll();
    $wishlistStmt = $db->prepare("
        SELECT w.*, p.product_name, p.product_id
        FROM wishlist w
        JOIN products p ON w.product_id = p.product_id
        WHERE w.user_id = :id
        ORDER BY w.added_at DESC
        LIMIT 20
    ");
    $wishlistStmt->execute(['id' => $userId]);
    $userWishlist = $wishlistStmt->fetchAll();
} catch (PDOException $e) {
    error_log("User details load error: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title"><?php echo sanitizeInput($user['full_name']); ?></h1>
        <p class="admin-page-desc">User ID
    </div>
    <div>
        <a href="index.php" class="admin-btn admin-btn-secondary">
            <span class="material-symbols-rounded">arrow_back</span> Back to Users List
        </a>
    </div>
</div>
<div class="admin-stats-grid">
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #e8f0fe; color: #1a73e8;">
            <span class="material-symbols-rounded">shopping_bag</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Total Orders</span>
            <span class="admin-stat-value"><?php echo number_format($userStats['total_orders']); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #e6f4ea; color: #137333;">
            <span class="material-symbols-rounded">payments</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Total Spent</span>
            <span class="admin-stat-value">â‚¹<?php echo number_format($userStats['total_spent'], 2); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #fce8e6; color: #c5221f;">
            <span class="material-symbols-rounded">favorite</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Wishlist Items</span>
            <span class="admin-stat-value"><?php echo number_format($wishlistCount); ?></span>
        </div>
    </div>
    <div class="admin-stat-card">
        <div class="admin-stat-icon-wrapper" style="background-color: #fef7e0; color: #b06000;">
            <span class="material-symbols-rounded">rate_review</span>
        </div>
        <div class="admin-stat-info">
            <span class="admin-stat-label">Reviews</span>
            <span class="admin-stat-value"><?php echo number_format($reviewsCount); ?></span>
        </div>
    </div>
</div>
<div class="details-layout">
    <div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">person</span> Customer Profile
            </h2>
            <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
                <div class="user-avatar-large">
                    <?php echo substr(sanitizeInput($user['full_name']), 0, 1); ?>
                </div>
                <div>
                    <h3 style="margin: 0; font-size: 1.15rem; font-weight: 500;"><?php echo sanitizeInput($user['full_name']); ?></h3>
                    <div style="margin-top: 0.35rem;">
                        <?php if ((int)$user['is_admin'] === 1): ?>
                            <span class="admin-badge admin-badge-success">Administrator</span>
                        <?php else: ?>
                            <span class="admin-badge admin-badge-info">Customer</span>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
            <div class="admin-info-list">
                <div class="admin-info-item">
                    <label>Email Address</label>
                    <span><?php echo sanitizeInput($user['email']); ?></span>
                </div>
                <div class="admin-info-item">
                    <label>Phone Number</label>
                    <span><?php echo !empty($user['phone_number']) ? sanitizeInput($user['phone_number']) : '<span style="color: var(--text-secondary-color); font-style: italic;">Not Provided</span>'; ?></span>
                </div>
                <div class="admin-info-item">
                    <label>Account Created</label>
                    <span><?php echo date('F d, Y - H:i', strtotime($user['created_at'])); ?></span>
                </div>
            </div>
        </div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">location_on</span> Default Address
            </h2>
            <div class="address-box">
                <?php if (!empty($user['address'])): ?>
                    <?php echo nl2br(sanitizeInput($user['address'])); ?>
                <?php else: ?>
                    <span style="color: var(--text-secondary-color); font-style: italic;">No shipping address stored for this account yet.</span>
                <?php endif; ?>
            </div>
        </div>
    </div>
    <div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">shopping_bag</span> Order History
            </h2>
            <?php if (count($userOrders) > 0): ?>
                <div class="admin-table-wrapper">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Date</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th style="text-align: center;">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($userOrders as $ord): ?>
                                <tr>
                                    <td><strong>
                                    <td><?php echo date('M d, Y', strtotime($ord['order_date'])); ?></td>
                                    <td style="font-weight: 600;">â‚¹<?php echo number_format($ord['total_amount'], 2); ?></td>
                                    <td>
                                        <?php
                                        $st = strtolower($ord['status']);
                                        $bClass = getStatusBadgeClass($ord['status']);
                                        ?>
                                        <span class="admin-badge <?php echo $bClass; ?>">
                                            <?php echo sanitizeInput($ord['status']); ?>
                                        </span>
                                    </td>
                                    <td style="text-align: center;">
                                        <a href="../orders/order-details.php?id=<?php echo $ord['order_id']; ?>" class="btn-icon" title="View Order">
                                            <span class="material-symbols-rounded">visibility</span>
                                        </a>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php else: ?>
                <p style="color: var(--text-secondary-color); text-align: center; margin: 1rem 0;">No orders placed by this user yet.</p>
            <?php endif; ?>
        </div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">rate_review</span> User Reviews
            </h2>
            <?php if (count($userReviews) > 0): ?>
                <div class="admin-table-wrapper">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Rating</th>
                                <th>Comment</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($userReviews as $rev): ?>
                                <tr>
                                    <td style="font-weight: 500;"><?php echo sanitizeInput($rev['product_name']); ?></td>
                                    <td>
                                        <div style="display: flex; color: #f2994a;">
                                            <?php for ($i = 1; $i <= 5; $i++): ?>
                                                <span class="material-symbols-rounded" style="font-size: 1.15rem; font-variation-settings: 'FILL' <?php echo $i <= $rev['rating'] ? '1' : '0'; ?>;">star</span>
                                            <?php endfor; ?>
                                        </div>
                                    </td>
                                    <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary-color);">
                                        <?php echo sanitizeInput($rev['comment'] ?: 'No comment provided'); ?>
                                    </td>
                                    <td><?php echo date('M d, Y', strtotime($rev['created_at'])); ?></td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php else: ?>
                <p style="color: var(--text-secondary-color); text-align: center; margin: 1rem 0;">No reviews written by this user yet.</p>
            <?php endif; ?>
        </div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">favorite</span> Wishlist Items
            </h2>
            <?php if (count($userWishlist) > 0): ?>
                <div class="admin-table-wrapper">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Product Name</th>
                                <th>Added Date</th>
                                <th style="text-align: center;">View in Store</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($userWishlist as $wish): ?>
                                <tr>
                                    <td style="font-weight: 500;"><?php echo sanitizeInput($wish['product_name']); ?></td>
                                    <td><?php echo date('M d, Y', strtotime($wish['added_at'])); ?></td>
                                    <td style="text-align: center;">
                                        <a href="../../products/product-detail.php?id=<?php echo $wish['product_id']; ?>" target="_blank" class="btn-icon" title="View Product">
                                            <span class="material-symbols-rounded">open_in_new</span>
                                        </a>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php else: ?>
                <p style="color: var(--text-secondary-color); text-align: center; margin: 1rem 0;">No items in user's wishlist.</p>
            <?php endif; ?>
        </div>
    </div>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
