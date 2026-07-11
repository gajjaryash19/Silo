<?php
$pageTitle = "Reviews Moderation";
$pageName = "Reviews";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

$search = isset($_GET['search']) ? trim($_GET['search']) : '';

try {
    // Select reviews with a subquery check verifying if user has completed orders for this product
    if ($search !== '') {
        $stmt = $db->prepare("
            SELECT r.*, p.product_name, u.full_name, u.email,
                   (SELECT COUNT(*) 
                    FROM orders o 
                    JOIN order_items oi ON o.order_id = oi.order_id 
                    JOIN product_variants pv ON oi.variant_id = pv.variant_id 
                    WHERE o.user_id = r.user_id 
                      AND pv.product_id = r.product_id 
                      AND o.status IN ('Delivered', 'Completed', 'Approved')
                   ) AS verified_purchase
            FROM reviews r 
            JOIN products p ON r.product_id = p.product_id
            JOIN users u ON r.user_id = u.id
            WHERE p.product_name LIKE :search1 
               OR u.full_name LIKE :search2 
               OR r.comment LIKE :search3
            ORDER BY r.created_at DESC
        ");
        $stmt->execute([
            'search1' => "%$search%",
            'search2' => "%$search%",
            'search3' => "%$search%"
        ]);
    } else {
        $stmt = $db->query("
            SELECT r.*, p.product_name, u.full_name, u.email,
                   (SELECT COUNT(*) 
                    FROM orders o 
                    JOIN order_items oi ON o.order_id = oi.order_id 
                    JOIN product_variants pv ON oi.variant_id = pv.variant_id 
                    WHERE o.user_id = r.user_id 
                      AND pv.product_id = r.product_id 
                      AND o.status IN ('Delivered', 'Completed', 'Approved')
                   ) AS verified_purchase
            FROM reviews r 
            JOIN products p ON r.product_id = p.product_id
            JOIN users u ON r.user_id = u.id
            ORDER BY r.created_at DESC
        ");
    }
    $reviews = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Reviews query error: " . $e->getMessage());
    $reviews = [];
}
?>

<div class="panel-header">
    <div>
        <h1 class="panel-title">Reviews</h1>
        <p class="panel-desc">Moderate customer product ratings, reviews, and verified purchases.</p>
    </div>
</div>

<div class="panel-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search reviews..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>

    <?php if (count($reviews) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">ID</th>
                        <th>Product</th>
                        <th>User</th>
                        <th>Rating</th>
                        <th>Comment</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th style="width: 140px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($reviews as $rev): ?>
                        <tr>
                            <td>#<?php echo sanitizeInput($rev['review_id']); ?></td>
                            <td>
                                <span style="font-weight: 500;"><?php echo sanitizeInput($rev['product_name']); ?></span>
                            </td>
                            <td>
                                <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                                    <span style="font-weight: 500;"><?php echo sanitizeInput($rev['full_name']); ?></span>
                                    <span style="font-size: 0.8rem; color: var(--text-secondary-color);"><?php echo sanitizeInput($rev['email']); ?></span>
                                    
                                    <?php if ($rev['verified_purchase'] > 0): ?>
                                        <div style="display: inline-flex; align-items: center; gap: 0.25rem; margin-top: 0.2rem;">
                                            <span class="badge badge-success" style="font-size: 0.7rem; padding: 0.15rem 0.5rem; display: inline-flex; align-items: center; gap: 0.2rem;">
                                                <span class="material-symbols-rounded" style="font-size: 0.85rem; font-weight: bold;">verified</span>
                                                Verified Purchase
                                            </span>
                                        </div>
                                    <?php else: ?>
                                        <div style="display: inline-flex; align-items: center; gap: 0.25rem; margin-top: 0.2rem;">
                                            <span class="badge" style="background-color: #f1f3f4; color: #5f6368; font-size: 0.7rem; padding: 0.15rem 0.5rem; border: 1px solid rgba(0,0,0,0.06); display: inline-flex; align-items: center; gap: 0.2rem;">
                                                <span class="material-symbols-rounded" style="font-size: 0.85rem;">info</span>
                                                Not Verified
                                            </span>
                                        </div>
                                    <?php endif; ?>
                                </div>
                            </td>
                            <td>
                                <div style="display: flex; color: #f2994a;">
                                    <?php for ($i = 1; $i <= 5; $i++): ?>
                                        <span class="material-symbols-rounded" style="font-size: 1.15rem; font-variation-settings: 'FILL' <?php echo $i <= $rev['rating'] ? '1' : '0'; ?>;">star</span>
                                    <?php endfor; ?>
                                </div>
                            </td>
                            <td style="color: var(--text-secondary-color); max-width: 300px;"><?php echo sanitizeInput($rev['comment']); ?></td>
                            <td>
                                <?php 
                                $status = strtolower($rev['status']);
                                if ($status === 'approved') {
                                    echo '<span class="badge badge-success">Approved</span>';
                                } elseif ($status === 'rejected') {
                                    echo '<span class="badge badge-error">Rejected</span>';
                                } else {
                                    echo '<span class="badge badge-warning">Pending</span>';
                                }
                                ?>
                            </td>
                            <td><?php echo date('Y-m-d', strtotime($rev['created_at'])); ?></td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center; gap: 0.25rem;">
                                    <?php if ($status !== 'approved'): ?>
                                        <a href="approve.php?id=<?php echo $rev['review_id']; ?>" class="btn-icon" style="color: #137333; background-color: #e6f4ea;" title="Approve Review">
                                            <span class="material-symbols-rounded">check</span>
                                        </a>
                                    <?php endif; ?>
                                    
                                    <?php if ($status !== 'rejected'): ?>
                                        <a href="reject.php?id=<?php echo $rev['review_id']; ?>" class="btn-icon" style="color: #b06000; background-color: #fef7e0;" title="Reject Review">
                                            <span class="material-symbols-rounded">block</span>
                                        </a>
                                    <?php endif; ?>
                                    
                                    <a href="delete.php?id=<?php echo $rev['review_id']; ?>" class="btn-icon btn-delete" style="background-color: #fce8e6;" title="Delete Permanently" onclick="return confirm('Are you sure you want to permanently delete this review?');">
                                        <span class="material-symbols-rounded">delete</span>
                                    </a>
                                </div>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="empty-state">
            <div class="empty-icon">
                <span class="material-symbols-rounded">reviews</span>
            </div>
            <h3 class="empty-title">No reviews found</h3>
            <p class="empty-desc">No product reviews exist or matched your query.</p>
        </div>
    <?php endif; ?>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
