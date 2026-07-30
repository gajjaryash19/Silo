<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

AuthMiddleware::requireAuth(false);

$pageTitle = "My Profile - The Mobile Store";
include __DIR__ . '/../includes/header.php';

$userId = $_SESSION['user_id'];
$db = getDatabaseConnection();

try {
    
    $userStmt = $db->prepare("SELECT * FROM users WHERE id = :id");
    $userStmt->execute(['id' => $userId]);
    $userData = $userStmt->fetch();

    if (!$userData) {
        header("Location: " . $relativePrefix . "api/auth/logout.php");
        exit;
    }

    $orderStmt = $db->prepare("
        SELECT * FROM orders 
        WHERE user_id = :user_id 
        ORDER BY order_date DESC
    ");
    $orderStmt->execute(['user_id' => $userId]);
    $orders = $orderStmt->fetchAll();

    $itemsStmt = $db->prepare("
        SELECT oi.*, oi.price_per_item AS price, pv.color, pv.storage_gb, pv.ram_gb, p.product_name
        FROM order_items oi
        INNER JOIN product_variants pv ON oi.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE oi.order_id IN (SELECT order_id FROM orders WHERE user_id = :user_id)
    ");
    $itemsStmt->execute(['user_id' => $userId]);
    $allItems = $itemsStmt->fetchAll();

    $orderItems = [];
    foreach ($allItems as $item) {
        $orderItems[$item['order_id']][] = $item;
    }

    ensureReturnRequestsTableExists($db);
    $userReturns = [];
    try {
        $retStmt = $db->prepare("SELECT * FROM return_requests WHERE user_id = :user_id ORDER BY created_at DESC");
        $retStmt->execute(['user_id' => $userId]);
        foreach ($retStmt->fetchAll() as $r) {
            if (!isset($userReturns[$r['order_id']])) {
                $userReturns[$r['order_id']] = $r;
            }
        }
    } catch (PDOException $e) {
        error_log("Return fetch error in profile: " . $e->getMessage());
    }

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

$requestedTab = isset($_GET['tab']) ? strtolower(trim($_GET['tab'])) : 'personal-info';
if (in_array($requestedTab, ['orders', 'order-history', 'my-orders'])) {
    $activeTab = 'order-history';
} elseif (in_array($requestedTab, ['wishlist', 'my-wishlist', 'favorites'])) {
    $activeTab = 'my-wishlist';
} elseif (in_array($requestedTab, ['password', 'change-password'])) {
    $activeTab = 'change-password';
} else {
    $activeTab = 'personal-info';
}
?>

<link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/pages/profile.css">

<main class="profile-page-container">
    <div class="profile-layout">
        
        <aside class="profile-sidebar">
            <div class="sidebar-user-card">
                <div class="user-avatar-circle">
                    <span class="material-symbols-rounded">person</span>
                </div>
                <h3><?php echo sanitizeInput($userData['full_name']); ?></h3>
                <p><?php echo sanitizeInput($userData['email']); ?></p>
                <span class="member-since">Member since <?php echo date('M Y', strtotime($userData['created_at'])); ?></span>
            </div>

            <div class="profile-tabs-menu">
                <button class="tab-btn <?php echo $activeTab === 'personal-info' ? 'active' : ''; ?>" data-target="personal-info">
                    <span class="material-symbols-rounded">person</span> Personal Information
                </button>
                <button class="tab-btn <?php echo $activeTab === 'change-password' ? 'active' : ''; ?>" data-target="change-password">
                    <span class="material-symbols-rounded">lock</span> Change Password
                </button>
                <button class="tab-btn <?php echo $activeTab === 'order-history' ? 'active' : ''; ?>" data-target="order-history">
                    <span class="material-symbols-rounded">local_mall</span> Order History
                </button>
                <button class="tab-btn <?php echo $activeTab === 'my-wishlist' ? 'active' : ''; ?>" data-target="my-wishlist">
                    <span class="material-symbols-rounded">favorite</span> My Wishlist
                </button>
            </div>
        </aside>

        <section class="profile-content-area">
            
            <div class="profile-tab-content <?php echo $activeTab === 'personal-info' ? 'active' : ''; ?>" id="personal-info">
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

            <div class="profile-tab-content <?php echo $activeTab === 'change-password' ? 'active' : ''; ?>" id="change-password">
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

            <div class="profile-tab-content <?php echo $activeTab === 'order-history' ? 'active' : ''; ?>" id="order-history">
                <h2>Order History</h2>
                <p class="tab-subtitle">Track and review your past purchases.</p>

                <?php if (count($orders) > 0): ?>
                    <div class="orders-list">
                        <?php foreach ($orders as $order): ?>
                            <div class="order-card">
                                <div class="order-card-header">
                                    <div>
                                        <span class="order-id-label">Order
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
                                    <div class="order-footer-right" style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                                        <?php 
                                        $hasReturn = isset($userReturns[$order['order_id']]) ? $userReturns[$order['order_id']] : null;
                                        if ($hasReturn): 
                                        ?>
                                            <span class="return-badge status-<?php echo strtolower(sanitizeInput($hasReturn['status'])); ?>">
                                                <span class="material-symbols-rounded" style="font-size:1rem;">replay</span> Return: <?php echo sanitizeInput(ucfirst($hasReturn['status'])); ?>
                                            </span>
                                            <button type="button" class="btn-return-details" data-return='<?php echo htmlspecialchars(json_encode($hasReturn), ENT_QUOTES, 'UTF-8'); ?>'>
                                                <span class="material-symbols-rounded">info</span> Return Details
                                            </button>
                                        <?php elseif (strtolower($order['status']) === 'delivered'): ?>
                                            <button type="button" class="btn-return-request" data-order-id="<?php echo $order['order_id']; ?>">
                                                <span class="material-symbols-rounded">assignment_return</span> Return Product
                                            </button>
                                        <?php endif; ?>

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

            <div class="profile-tab-content <?php echo $activeTab === 'my-wishlist' ? 'active' : ''; ?>" id="my-wishlist">
                <h2>My Wishlist</h2>
                <p class="tab-subtitle">Your bookmarked and favorited devices.</p>

                <?php if (count($wishlistProducts) > 0): ?>
                    <div class="products-grid" style="display: flex; flex-wrap: wrap; gap: 2rem; justify-content: flex-start;">
                        <?php foreach ($wishlistProducts as $prod): ?>
                            <div class="product-item-card" style="width: 260px; position: relative;">
                                <button type="button" class="wishlist-card-btn active" data-product-id="<?php echo $prod['product_id']; ?>" title="Remove from Wishlist" aria-label="Remove from Wishlist">
                                    <span class="material-symbols-rounded">favorite</span>
                                </button>
                                <a href="<?php echo $relativePrefix; ?>products/detail.php?id=<?php echo $prod['product_id']; ?>" class="product-link">
                                    <div class="product-image-container">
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

<div class="modal-overlay" id="returnRequestModal">
    <div class="modal-card">
        <div class="modal-header">
            <h3><span class="material-symbols-rounded">assignment_return</span> Product Return Request</h3>
            <button type="button" class="modal-close-btn" id="closeReturnModal">&times;</button>
        </div>
        <form action="<?php echo $relativePrefix; ?>api/returns.php" method="POST" id="form-submit-return">
            <div class="modal-body">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="action" value="submit_return">
                <input type="hidden" name="order_id" id="return_modal_order_id" value="">

                <div class="form-group">
                    <label for="return_reason">Reason for Return <span style="color:red;">*</span></label>
                    <select id="return_reason" name="reason" required>
                        <option value="" disabled selected>Select a reason...</option>
                        <option value="Defective / Damaged Item">Defective / Damaged Item</option>
                        <option value="Wrong Item Received">Wrong Item Received</option>
                        <option value="Item Not as Described">Item Not as Described</option>
                        <option value="Performance or Technical Issue">Performance or Technical Issue</option>
                        <option value="Changed Mind / No Longer Needed">Changed Mind / No Longer Needed</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="return_comments">Additional Details / Comments</label>
                    <textarea id="return_comments" name="comments" rows="4" placeholder="Please describe the issue or details regarding your return request..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="modal-btn-secondary" id="cancelReturnModal">Cancel</button>
                <button type="submit" class="btn-primary-action">Submit Return Request</button>
            </div>
        </form>
    </div>
</div>

<div class="modal-overlay" id="returnDetailsModal">
    <div class="modal-card">
        <div class="modal-header">
            <h3><span class="material-symbols-rounded">info</span> Return Request Status</h3>
            <button type="button" class="modal-close-btn" id="closeReturnDetailsModal">&times;</button>
        </div>
        <div class="modal-body">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.25rem; padding-bottom:0.75rem; border-bottom:1px solid rgba(0,0,0,0.06);">
                <span style="color:var(--text-secondary-color); font-size:0.9rem;">Return Request ID: <strong id="detail_return_id" style="color:var(--text-primary-color);">#</strong></span>
                <span class="return-badge" id="detail_return_badge">Pending</span>
            </div>
            
            <div class="form-group">
                <label>Reason for Return</label>
                <div id="detail_return_reason" class="modal-detail-box"></div>
            </div>

            <div class="form-group">
                <label>Your Comments</label>
                <div id="detail_return_comments" class="modal-detail-box modal-detail-muted"></div>
            </div>

            <div class="form-group" id="admin_notes_container" style="display:none;">
                <label style="color:#0b57d0;">Admin Remarks / Response</label>
                <div id="detail_admin_notes" class="modal-detail-box modal-detail-admin"></div>
            </div>

            <div style="font-size:0.825rem; color:var(--text-secondary-color); margin-top:1.25rem;" id="detail_return_date">Submitted on: </div>
        </div>
        <div class="modal-footer" id="detail_modal_footer">
            <button type="button" class="modal-btn-secondary" id="closeDetailBtn">Close</button>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', () => {
    
    function showToast(message, type = 'success') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style.cssText = 'position:fixed; top:24px; right:24px; z-index:10000; display:flex; flex-direction:column; gap:10px; pointer-events:none;';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = `alert alert-${type}`;
        toast.style.cssText = 'pointer-events:auto; min-width:280px; max-width:420px; box-shadow:0 10px 30px rgba(0,0,0,0.15); border-radius:12px; font-weight:500; font-size:0.9rem; border:1px solid rgba(0,0,0,0.08); transition:all 0.3s ease; opacity:0; transform:translateY(-10px);';
        
        let iconName = 'check_circle';
        if (type === 'error' || type === 'danger') iconName = 'error';
        if (type === 'warning') iconName = 'warning';

        toast.innerHTML = `<span class="material-symbols-rounded alert-icon" style="font-size:1.25rem;">${iconName}</span><span>${message}</span>`;
        container.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-10px)';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
    window.showToast = showToast;

    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.profile-tab-content');

    const activateTab = (targetId) => {
        if (!targetId) return;
        let matchedTab = null;
        let matchedContent = null;

        tabs.forEach(t => {
            const attr = t.getAttribute('data-target');
            if (attr === targetId || attr === 'tab-' + targetId || ('tab-' + attr) === targetId) {
                matchedTab = t;
            }
        });

        tabContents.forEach(c => {
            if (c.id === targetId || c.id === 'tab-' + targetId || ('tab-' + c.id) === targetId) {
                matchedContent = c;
            }
        });

        if (matchedTab && matchedContent) {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            matchedTab.classList.add('active');
            matchedContent.classList.add('active');
        }
    };

    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    const hashParam = window.location.hash.replace('#', '');
    const savedTab = tabParam || hashParam || localStorage.getItem('profile_active_tab');

    if (savedTab) {
        activateTab(savedTab);
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-target');
            activateTab(target);
            const cleanName = target.replace('tab-', '');
            localStorage.setItem('profile_active_tab', cleanName);
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.set('tab', cleanName);
            window.history.replaceState(null, '', newUrl.toString());
        });
    });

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
                showToast(data.message, data.success ? 'success' : 'error');
                if (data.success) {
                    const newName = document.getElementById('full_name').value;
                    const sidebarName = document.querySelector('.sidebar-user-card h3');
                    const headerName = document.querySelector('.profile-dropdown .user-name');
                    if (sidebarName) sidebarName.textContent = newName;
                    if (headerName) headerName.textContent = newName;
                }
            })
            .catch(err => {
                console.error(err);
                showToast('An error occurred. Please try again.', 'error');
            });
        });
    }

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
                showToast(data.message, data.success ? 'success' : 'error');
                if (data.success) {
                    passwordForm.reset();
                }
            })
            .catch(err => {
                console.error(err);
                showToast('An error occurred. Please try again.', 'error');
            });
        });
    }

    const returnModal = document.getElementById('returnRequestModal');
    const returnOrderInput = document.getElementById('return_modal_order_id');
    const closeReturnModal = document.getElementById('closeReturnModal');
    const cancelReturnModal = document.getElementById('cancelReturnModal');
    const formSubmitReturn = document.getElementById('form-submit-return');

    document.querySelectorAll('.btn-return-request').forEach(btn => {
        btn.addEventListener('click', () => {
            const orderId = btn.getAttribute('data-order-id');
            returnOrderInput.value = orderId;
            returnModal.classList.add('active');
        });
    });

    const hideReturnModal = () => {
        returnModal.classList.remove('active');
        if (formSubmitReturn) formSubmitReturn.reset();
    };

    if (closeReturnModal) closeReturnModal.addEventListener('click', hideReturnModal);
    if (cancelReturnModal) cancelReturnModal.addEventListener('click', hideReturnModal);

    if (formSubmitReturn) {
        formSubmitReturn.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(formSubmitReturn);

            fetch(formSubmitReturn.getAttribute('action'), {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                showToast(data.message, data.success ? 'success' : 'error');
                if (data.success) {
                    hideReturnModal();
                    setTimeout(() => window.location.reload(), 1200);
                }
            })
            .catch(err => {
                console.error(err);
                showToast('Failed to submit return request.', 'error');
            });
        });
    }

    const returnDetailsModal = document.getElementById('returnDetailsModal');
    const closeReturnDetailsModal = document.getElementById('closeReturnDetailsModal');
    const closeDetailBtn = document.getElementById('closeDetailBtn');

    document.querySelectorAll('.btn-return-details').forEach(btn => {
        btn.addEventListener('click', () => {
            const retDataRaw = btn.getAttribute('data-return');
            if (!retDataRaw) return;

            try {
                const retData = JSON.parse(retDataRaw);
                document.getElementById('detail_return_id').textContent = '#' + retData.return_id;
                
                const badge = document.getElementById('detail_return_badge');
                badge.className = 'return-badge status-' + (retData.status || '').toLowerCase();
                badge.textContent = retData.status || 'Requested';

                document.getElementById('detail_return_reason').textContent = retData.reason || 'Not specified';
                document.getElementById('detail_return_comments').textContent = retData.comments ? retData.comments : 'No comments provided.';
                
                const adminNotesContainer = document.getElementById('admin_notes_container');
                if (retData.admin_notes && retData.admin_notes.trim() !== '') {
                    document.getElementById('detail_admin_notes').textContent = retData.admin_notes;
                    adminNotesContainer.style.display = 'block';
                } else {
                    adminNotesContainer.style.display = 'none';
                }

                document.getElementById('detail_return_date').textContent = 'Submitted on: ' + (retData.created_at || 'N/A');

                const footer = document.getElementById('detail_modal_footer');
                footer.innerHTML = '<button type="button" class="modal-btn-secondary" id="closeDetailBtnDynamic">Close</button>';
                
                if (retData.status === 'Requested') {
                    const cancelBtn = document.createElement('button');
                    cancelBtn.type = 'button';
                    cancelBtn.className = 'btn-danger-action';
                    cancelBtn.textContent = 'Cancel Return Request';
                    cancelBtn.addEventListener('click', () => {
                        if (confirm('Are you sure you want to cancel this return request?')) {
                            const formData = new FormData();
                            formData.append('action', 'cancel_return');
                            formData.append('return_id', retData.return_id);
                            formData.append('csrf_token', '<?php echo generateCSRFToken(); ?>');

                            fetch('<?php echo $relativePrefix; ?>api/returns.php', {
                                method: 'POST',
                                body: formData
                            })
                            .then(res => res.json())
                            .then(data => {
                                showToast(data.message, data.success ? 'success' : 'error');
                                if (data.success) {
                                    setTimeout(() => window.location.reload(), 1200);
                                }
                            });
                        }
                    });
                    footer.appendChild(cancelBtn);
                }

                document.getElementById('closeDetailBtnDynamic').addEventListener('click', hideDetailModal);
                returnDetailsModal.classList.add('active');

            } catch (err) {
                console.error(err);
            }
        });
    });

    const hideDetailModal = () => {
        returnDetailsModal.classList.remove('active');
    };

    if (closeReturnDetailsModal) closeReturnDetailsModal.addEventListener('click', hideDetailModal);
    if (closeDetailBtn) closeDetailBtn.addEventListener('click', hideDetailModal);
});
</script>

<?php include __DIR__ . '/../includes/footer.php'; ?>