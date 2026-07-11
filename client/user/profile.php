<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

// Force authentication
AuthMiddleware::requireAuth(false);

$pageTitle = "My Profile - The Mobile Store";
include __DIR__ . '/../includes/header.php';

$userId = $_SESSION['user_id'];
$db = getDatabaseConnection();

try {
    // 1. Fetch complete user profile details
    $userStmt = $db->prepare("SELECT * FROM users WHERE id = :id");
    $userStmt->execute(['id' => $userId]);
    $userData = $userStmt->fetch();

    if (!$userData) {
        // Fallback if user doesn't exist
        header("Location: " . $relativePrefix . "api/auth/logout.php");
        exit;
    }

    // 2. Fetch all orders for this user
    $orderStmt = $db->prepare("
        SELECT * FROM orders 
        WHERE user_id = :user_id 
        ORDER BY order_date DESC
    ");
    $orderStmt->execute(['user_id' => $userId]);
    $orders = $orderStmt->fetchAll();

    // 3. Fetch all order items grouped by order_id
    $itemsStmt = $db->prepare("
        SELECT oi.*, oi.price_per_item AS price, pv.color, pv.storage_gb, pv.ram_gb, p.product_name
        FROM order_items oi
        INNER JOIN product_variants pv ON oi.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE oi.order_id IN (SELECT order_id FROM orders WHERE user_id = :user_id)
    ");
    $itemsStmt->execute(['user_id' => $userId]);
    $allItems = $itemsStmt->fetchAll();

    // Group items by order ID
    $orderItems = [];
    foreach ($allItems as $item) {
        $orderItems[$item['order_id']][] = $item;
    }

    // 4. Fetch user's wishlist products
    $wishlistStmt = $db->prepare("
        SELECT p.product_id, p.product_name, b.brand_name,
               MIN(pv.price) as starting_price,
               (SELECT image_url FROM product_color_images pci 
                WHERE pci.product_id = p.product_id 
                ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) as image_url,
               (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.product_id AND r.status = 'approved') as avg_rating,
               (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.product_id AND r.status = 'approved') as review_count
        FROM wishlist w
        INNER JOIN products p ON w.product_id = p.product_id
        INNER JOIN product_variants pv ON p.product_id = pv.product_id
        LEFT JOIN brands b ON p.brand_id = b.brand_id
        WHERE w.user_id = :user_id
        GROUP BY p.product_id
        ORDER BY w.added_at DESC
    ");
    $wishlistStmt->execute(['user_id' => $userId]);
    $wishlistProducts = $wishlistStmt->fetchAll();

} catch (PDOException $e) {
    error_log("Profile page error: " . $e->getMessage());
    $userData = [];
    $orders = [];
    $orderItems = [];
    $wishlistProducts = [];
}
?>

<link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/pages/profile.css">

<main class="profile-page-container">
    <div class="profile-layout">
        <!-- Sidebar Profile Summary -->
        <aside class="profile-sidebar">
            <div class="sidebar-user-card">
                <div class="user-avatar-circle">
                    <span class="material-symbols-rounded">person</span>
                </div>
                <h3><?php echo sanitizeInput($userData['full_name']); ?></h3>
                <p><?php echo sanitizeInput($userData['email']); ?></p>
                <span class="member-since">Member since <?php echo date('M Y', strtotime($userData['created_at'])); ?></span>
            </div>

            <!-- Tab Menu -->
            <div class="profile-tabs-menu">
                <button class="tab-btn active" data-target="personal-info">
                    <span class="material-symbols-rounded">person</span> Personal Information
                </button>
                <button class="tab-btn" data-target="change-password">
                    <span class="material-symbols-rounded">lock</span> Change Password
                </button>
                <button class="tab-btn" data-target="order-history">
                    <span class="material-symbols-rounded">local_mall</span> Order History
                </button>
                <button class="tab-btn" data-target="my-wishlist">
                    <span class="material-symbols-rounded">favorite</span> My Wishlist
                </button>
            </div>
        </aside>

        <!-- Content Area -->
        <section class="profile-content-area">
            <!-- Tab: Personal Info -->
            <div class="profile-tab-content active" id="personal-info">
                <h2>Personal Information</h2>
                <p class="tab-subtitle">Update your personal details and contact information.</p>
                
                <form action="<?php echo $relativePrefix; ?>api/profile/index.php" method="POST" id="form-update-profile">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <input type="hidden" name="action" value="update_profile">

                    <div class="form-group">
                        <label for="full_name">Full Name</label>
                        <input type="text" id="full_name" name="full_name" value="<?php echo sanitizeInput($userData['full_name']); ?>" required>
                    </div>

                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" value="<?php echo sanitizeInput($userData['email']); ?>" disabled class="input-disabled">
                        <small class="form-help-text">Email address cannot be changed.</small>
                    </div>

                    <div class="form-group">
                        <label for="phone_number">Phone Number</label>
                        <input type="text" id="phone_number" name="phone_number" value="<?php echo sanitizeInput($userData['phone_number']); ?>" placeholder="Enter phone number">
                    </div>

                    <div class="form-group">
                        <label for="address">Delivery Address</label>
                        <textarea id="address" name="address" rows="4" placeholder="Enter delivery address"><?php echo sanitizeInput($userData['address']); ?></textarea>
                    </div>

                    <button type="submit" class="btn-save-profile">Save Changes</button>
                </form>
            </div>

            <!-- Tab: Change Password -->
            <div class="profile-tab-content" id="change-password">
                <h2>Change Password</h2>
                <p class="tab-subtitle">Secure your account by updating your password.</p>
                
                <form action="<?php echo $relativePrefix; ?>api/profile/index.php" method="POST" id="form-change-password">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <input type="hidden" name="action" value="change_password">

                    <div class="form-group">
                        <label for="current_password">Current Password</label>
                        <input type="password" id="current_password" name="current_password" required placeholder="Enter current password">
                    </div>

                    <div class="form-group">
                        <label for="new_password">New Password</label>
                        <input type="password" id="new_password" name="new_password" required placeholder="Enter new password (min. 6 characters)">
                    </div>

                    <div class="form-group">
                        <label for="confirm_new_password">Confirm New Password</label>
                        <input type="password" id="confirm_new_password" name="confirm_new_password" required placeholder="Confirm new password">
                    </div>

                    <button type="submit" class="btn-save-profile">Update Password</button>
                </form>
            </div>

            <!-- Tab: Order History -->
            <div class="profile-tab-content" id="order-history">
                <h2>Order History</h2>
                <p class="tab-subtitle">Track and review your past purchases.</p>

                <?php if (count($orders) > 0): ?>
                    <div class="orders-list">
                        <?php foreach ($orders as $order): ?>
                            <div class="order-card">
                                <div class="order-card-header">
                                    <div>
                                        <span class="order-id-label">Order #<?php echo $order['order_id']; ?></span>
                                        <span class="order-date"><?php echo date('M d, Y', strtotime($order['order_date'])); ?></span>
                                    </div>
                                    <span class="order-status-badge status-<?php echo strtolower(str_replace(' ', '-', $order['status'])); ?>">
                                        <?php echo sanitizeInput(ucfirst($order['status'])); ?>
                                    </span>
                                </div>
                                
                                <div class="order-card-body">
                                    <h4 class="items-title">Items Ordered</h4>
                                    <ul class="order-items-list">
                                        <?php 
                                        $items = isset($orderItems[$order['order_id']]) ? $orderItems[$order['order_id']] : [];
                                        foreach ($items as $item): 
                                        ?>
                                            <li>
                                                <span class="item-name">
                                                    <strong><?php echo sanitizeInput($item['product_name']); ?></strong>
                                                    (<?php echo sanitizeInput($item['color']); ?>, <?php echo $item['storage_gb']; ?>GB/<?php echo $item['ram_gb']; ?>GB RAM)
                                                </span>
                                                <span class="item-qty-price">
                                                    Qty: <?php echo $item['quantity']; ?> × ₹<?php echo number_format($item['price'], 2); ?>
                                                </span>
                                            </li>
                                        <?php endforeach; ?>
                                    </ul>
                                </div>

                                <div class="order-card-footer">
                                    <span class="payment-method">Paid via <?php echo sanitizeInput(strtoupper($order['payment_method'])); ?></span>
                                    <div class="order-footer-right" style="display: flex; align-items: center; gap: 1rem;">
                                        <a href="../checkout/invoice.php?id=<?php echo $order['order_id']; ?>" target="_blank" class="btn-invoice">
                                            <span class="material-symbols-rounded">receipt_long</span> Invoice
                                        </a>
                                        <span class="order-total">Total: <strong>₹<?php echo number_format($order['total_amount'], 2); ?></strong></span>
                                    </div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php else: ?>
                    <div class="empty-orders-state">
                        <span class="material-symbols-rounded">shopping_bag</span>
                        <h3>No orders yet</h3>
                        <p>Looks like you haven't placed any orders yet. Browse our catalog and start shopping!</p>
                        <a href="<?php echo $relativePrefix; ?>products/index.php" class="hero-btn hero-btn-primary" style="margin-top: 1.5rem; text-decoration: none;">Browse Catalog</a>
                    </div>
                <?php endif; ?>
            </div>

            <!-- Tab: My Wishlist -->
            <div class="profile-tab-content" id="my-wishlist">
                <h2>My Wishlist</h2>
                <p class="tab-subtitle">Your bookmarked and favorited devices.</p>

                <?php if (count($wishlistProducts) > 0): ?>
                    <div class="products-grid" style="display: flex; flex-wrap: wrap; gap: 2rem; justify-content: flex-start;">
                        <?php foreach ($wishlistProducts as $prod): ?>
                            <div class="product-item-card" style="width: 260px; position: relative;">
                                <a href="<?php echo $relativePrefix; ?>products/detail.php?id=<?php echo $prod['product_id']; ?>" class="product-link">
                                    <div class="product-image-container">
                                        <button type="button" class="wishlist-card-btn active" data-product-id="<?php echo $prod['product_id']; ?>" title="Remove from Wishlist">
                                            <span class="material-symbols-rounded">favorite</span>
                                        </button>
                                        <?php if ($prod['image_url']): ?>
                                            <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($prod['image_url']); ?>" alt="<?php echo sanitizeInput($prod['product_name']); ?>" class="product-card-img">
                                        <?php else: ?>
                                            <div class="product-card-img-placeholder">
                                                <span class="material-symbols-rounded">smartphone</span>
                                            </div>
                                        <?php endif; ?>
                                    </div>
                                    <div class="product-info">
                                        <span class="product-brand-tag"><?php echo sanitizeInput($prod['brand_name']); ?></span>
                                        <h3 class="product-title"><?php echo sanitizeInput($prod['product_name']); ?></h3>
                                        
                                        <div class="product-rating-row">
                                            <?php if ($prod['review_count'] > 0): ?>
                                                <span class="rating-stars">
                                                    <?php
                                                    $stars = round($prod['avg_rating']);
                                                    for ($i = 1; $i <= 5; $i++) {
                                                        echo $i <= $stars ? '★' : '☆';
                                                    }
                                                    ?>
                                                </span>
                                                <span class="rating-value"><?php echo $prod['avg_rating']; ?> (<?php echo $prod['review_count']; ?>)</span>
                                            <?php else: ?>
                                                <span class="rating-stars-empty">☆☆☆☆☆</span>
                                                <span class="rating-value">No reviews</span>
                                            <?php endif; ?>
                                        </div>
                                        
                                        <div class="product-price-row">
                                            <span class="price-from">From</span>
                                            <span class="price-amount">₹<?php echo number_format($prod['starting_price'], 2); ?></span>
                                        </div>
                                    </div>
                                </a>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php else: ?>
                    <div class="empty-orders-state">
                        <span class="material-symbols-rounded">favorite</span>
                        <h3>Your wishlist is empty</h3>
                        <p>Bookmark devices you like to keep track of them here.</p>
                        <a href="<?php echo $relativePrefix; ?>products/index.php" class="hero-btn hero-btn-primary" style="margin-top: 1.5rem; text-decoration: none;">Browse Catalog</a>
                    </div>
                <?php endif; ?>
            </div>
        </section>
    </div>
</main>

<script>
document.addEventListener('DOMContentLoaded', () => {
    // 1. Tab Switcher Logic
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.profile-tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-target');

            // Remove active states
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            // Add active states
            tab.classList.add('active');
            document.getElementById(target).classList.add('active');
        });
    });

    // 2. Profile Details AJAX Submit
    const profileForm = document.getElementById('form-update-profile');
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(profileForm);

            fetch(profileForm.getAttribute('action'), {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                alert(data.message);
                if (data.success) {
                    // Update user name in sidebar/header dynamically
                    const newName = document.getElementById('full_name').value;
                    const sidebarName = document.querySelector('.sidebar-user-card h3');
                    const headerName = document.querySelector('.profile-dropdown .user-name');
                    if (sidebarName) sidebarName.textContent = newName;
                    if (headerName) headerName.textContent = newName;
                }
            })
            .catch(err => {
                console.error(err);
                alert('An error occurred. Please try again.');
            });
        });
    }

    // 3. Change Password AJAX Submit
    const passwordForm = document.getElementById('form-change-password');
    if (passwordForm) {
        passwordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(passwordForm);

            fetch(passwordForm.getAttribute('action'), {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                alert(data.message);
                if (data.success) {
                    passwordForm.reset();
                }
            })
            .catch(err => {
                console.error(err);
                alert('An error occurred. Please try again.');
            });
        });
    }
});
</script>

<?php include __DIR__ . '/../includes/footer.php'; ?>
