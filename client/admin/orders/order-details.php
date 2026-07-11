<?php
$pageTitle = "Order Details";
$pageName = "Orders";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

$orderId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($orderId <= 0) {
    header("Location: index.php");
    exit;
}

try {
    // 1. Fetch Order and Customer details
    $orderStmt = $db->prepare("
        SELECT o.*, u.full_name, u.email, u.phone_number 
        FROM orders o 
        JOIN users u ON o.user_id = u.id 
        WHERE o.order_id = :order_id
    ");
    $orderStmt->execute(['order_id' => $orderId]);
    $order = $orderStmt->fetch();

    if (!$order) {
        header("Location: index.php");
        exit;
    }

    // 2. Fetch Order Items details
    $itemsStmt = $db->prepare("
        SELECT oi.*, pv.color, pv.storage_gb, pv.ram_gb, p.product_name, p.product_id,
               (SELECT image_url FROM product_color_images pci 
                WHERE pci.product_id = p.product_id AND pci.color = pv.color 
                ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) as image_url
        FROM order_items oi
        JOIN product_variants pv ON oi.variant_id = pv.variant_id
        JOIN products p ON pv.product_id = p.product_id
        WHERE oi.order_id = :order_id
    ");
    $itemsStmt->execute(['order_id' => $orderId]);
    $items = $itemsStmt->fetchAll();

    // 3. Fetch Payment details
    $payStmt = $db->prepare("
        SELECT p.*, pm.method_name 
        FROM payments p
        JOIN payment_methods pm ON p.payment_method_id = pm.payment_method_id
        WHERE p.order_id = :order_id
        LIMIT 1
    ");
    $payStmt->execute(['order_id' => $orderId]);
    $payment = $payStmt->fetch();

} catch (PDOException $e) {
    error_log("Order details load error: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>

<style>
.details-layout {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 1.5rem;
    align-items: start;
    margin-top: 1.5rem;
}

.detail-card {
    background-color: var(--background-body-color);
    border-radius: var(--border-radius-xs);
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    padding: 1.5rem;
    border: 1px solid rgba(0,0,0,0.06);
    margin-bottom: 1.5rem;
}

.detail-card-title {
    font-family: var(--font-google), sans-serif;
    font-size: 1.1rem;
    font-weight: 500;
    margin-bottom: 1.25rem;
    color: var(--text-primary-color);
    border-bottom: 1px solid rgba(0,0,0,0.06);
    padding-bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem;
}

.info-item label {
    display: block;
    font-size: 0.8rem;
    color: var(--text-secondary-color);
    margin-bottom: 0.25rem;
}

.info-item span, .info-item strong {
    font-size: 0.95rem;
    color: var(--text-primary-color);
}

.shipping-address-box {
    grid-column: span 2;
    background-color: var(--background-light-color);
    padding: 1rem;
    border-radius: 8px;
    border: 1px solid rgba(0,0,0,0.04);
    margin-top: 0.5rem;
    font-size: 0.95rem;
    line-height: 1.5;
}

/* Status control buttons */
.status-action-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    margin-top: 1rem;
}

.btn-status-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.6rem 1rem;
    border-radius: 8px;
    font-family: var(--font-google), sans-serif;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.2s;
}

.btn-status-accept {
    background-color: #e6f4ea;
    color: #137333;
}
.btn-status-accept:hover {
    background-color: #d2ecd9;
}

.btn-status-reject {
    background-color: #fce8e6;
    color: #c5221f;
}
.btn-status-reject:hover {
    background-color: #fad2cf;
}

.btn-status-ship {
    background-color: #f3e8fd;
    color: #9334e9;
}
.btn-status-ship:hover {
    background-color: #e8d0fb;
}

.btn-status-out-for-delivery {
    background-color: #fff3cd;
    color: #664d03;
}
.btn-status-out-for-delivery:hover {
    background-color: #ffe8a1;
}

.btn-status-deliver {
    background-color: #e6f4ea;
    color: #137333;
    border: 1px solid #137333;
}
.btn-status-deliver:hover {
    background-color: #d2ecd9;
}

.btn-status-cancel {
    background-color: #f1f3f4;
    color: #5f6368;
}
.btn-status-cancel:hover {
    background-color: #e8eaed;
}

.order-items-table {
    width: 100%;
    border-collapse: collapse;
}

.order-items-table th, .order-items-table td {
    padding: 0.75rem 1rem;
    text-align: left;
    border-bottom: 1px solid rgba(0,0,0,0.06);
}

.order-items-table th {
    font-weight: 500;
    color: var(--text-secondary-color);
    font-size: 0.85rem;
    background-color: var(--background-light-color);
}

.item-thumb {
    width: 48px;
    height: 48px;
    object-fit: contain;
    background-color: var(--background-light-color);
    border-radius: 4px;
    padding: 4px;
}

.item-meta-desc {
    font-size: 0.8rem;
    color: var(--text-secondary-color);
    margin-top: 0.2rem;
}
</style>

<div class="panel-header" style="display: flex; justify-content: space-between; align-items: center;">
    <div>
        <h1 class="panel-title">Order #<?php echo $order['order_id']; ?></h1>
        <p class="panel-desc">Placed on <?php echo date('M d, Y H:i', strtotime($order['order_date'])); ?></p>
    </div>
    <a href="index.php" class="btn-status-action btn-status-cancel" style="text-decoration: none;">
        <span class="material-symbols-rounded">arrow_back</span> Back to List
    </a>
</div>

<div id="alert-container"></div>

<div class="details-layout">
    <!-- Left Column: Items and Customer details -->
    <div>
        <!-- Order Items -->
        <div class="detail-card">
            <h2 class="detail-card-title">
                <span class="material-symbols-rounded">local_mall</span> Ordered Items
            </h2>
            <table class="order-items-table">
                <thead>
                    <tr>
                        <th style="width: 60px;">Image</th>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Qty</th>
                        <th style="text-align: right;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    <?php 
                    $subtotal = 0;
                    foreach ($items as $item): 
                        $itemTotal = $item['price_per_item'] * $item['quantity'];
                        $subtotal += $itemTotal;
                    ?>
                        <tr>
                            <td>
                                <?php if ($item['image_url']): ?>
                                    <img src="../../assets/media/products/<?php echo sanitizeInput($item['image_url']); ?>" alt="Thumb" class="item-thumb">
                                <?php else: ?>
                                    <div class="item-thumb" style="display: flex; align-items: center; justify-content: center;">
                                        <span class="material-symbols-rounded" style="color: var(--text-secondary-color);">smartphone</span>
                                    </div>
                                <?php endif; ?>
                            </td>
                            <td>
                                <div style="font-weight: 500;"><?php echo sanitizeInput($item['product_name']); ?></div>
                                <div class="item-meta-desc">
                                    Color: <?php echo sanitizeInput($item['color']); ?> | 
                                    Storage: <?php echo $item['storage_gb']; ?>GB | 
                                    RAM: <?php echo $item['ram_gb']; ?>GB
                                </div>
                            </td>
                            <td>₹<?php echo number_format($item['price_per_item'], 2); ?></td>
                            <td><?php echo $item['quantity']; ?></td>
                            <td style="text-align: right; font-weight: 500;">₹<?php echo number_format($itemTotal, 2); ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>

        <!-- Customer Information -->
        <div class="detail-card">
            <h2 class="detail-card-title">
                <span class="material-symbols-rounded">person</span> Customer Information
            </h2>
            <div class="info-grid">
                <div class="info-item">
                    <label>Full Name</label>
                    <strong><?php echo sanitizeInput($order['full_name']); ?></strong>
                </div>
                <div class="info-item">
                    <label>Email Address</label>
                    <span><?php echo sanitizeInput($order['email']); ?></span>
                </div>
                <div class="info-item" style="grid-column: span 2;">
                    <label>Phone Number</label>
                    <span><?php echo sanitizeInput($order['phone_number'] ?: 'Not Provided'); ?></span>
                </div>
                <div class="info-item" style="grid-column: span 2;">
                    <label>Shipping / Delivery Address</label>
                    <div class="shipping-address-box">
                        <?php echo nl2br(sanitizeInput($order['shipping_address'])); ?>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Right Column: Status Controls & Payments info -->
    <div>
        <!-- Order Status -->
        <div class="detail-card">
            <h2 class="detail-card-title">
                <span class="material-symbols-rounded">track_changes</span> Order Status
            </h2>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
                <span style="font-size: 0.9rem; color: var(--text-secondary-color);">Current Status</span>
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
                <span class="badge <?php echo $badgeClass; ?>" id="order-status-badge" style="font-size: 0.9rem; padding: 0.35rem 1rem;">
                    <?php echo sanitizeInput($order['status']); ?>
                </span>
            </div>

            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.06); margin: 1rem 0;">

            <label style="display: block; font-size: 0.8rem; color: var(--text-secondary-color); margin-bottom: 0.75rem; font-weight: 500;">UPDATE ORDER STATUS</label>
            <div class="status-action-grid">
                <button type="button" class="btn-status-action btn-status-accept" data-status="Accepted">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">check_circle</span> Accept
                </button>
                <button type="button" class="btn-status-action btn-status-reject" data-status="Rejected">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">block</span> Reject
                </button>
                <button type="button" class="btn-status-action btn-status-ship" data-status="Shipping">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">local_shipping</span> Ship
                </button>
                <button type="button" class="btn-status-action btn-status-out-for-delivery" data-status="Out for Delivery">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">delivery_dining</span> Out for Delivery
                </button>
                <button type="button" class="btn-status-action btn-status-deliver" data-status="Delivered" style="grid-column: span 2;">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">task_alt</span> Mark as Delivered
                </button>
                <button type="button" class="btn-status-action btn-status-cancel" data-status="Cancelled" style="grid-column: span 2; margin-top: 0.5rem;">
                    <span class="material-symbols-rounded" style="font-size: 1rem;">cancel</span> Cancel Order
                </button>
            </div>
        </div>

        <!-- Payment Details -->
        <div class="detail-card">
            <h2 class="detail-card-title">
                <span class="material-symbols-rounded">payments</span> Payment Details
            </h2>
            <div class="info-grid" style="grid-template-columns: 1fr;">
                <div class="info-item" style="display: flex; justify-content: space-between;">
                    <label>Method</label>
                    <strong><?php echo sanitizeInput($payment['method_name'] ?? strtoupper($order['payment_method'])); ?></strong>
                </div>
                <div class="info-item" style="display: flex; justify-content: space-between;">
                    <label>Amount Paid</label>
                    <span style="font-weight: 500;">₹<?php echo number_format($order['total_amount'], 2); ?></span>
                </div>
                <div class="info-item" style="display: flex; justify-content: space-between; align-items: center;">
                    <label>Payment Status</label>
                    <?php 
                    $payStatus = strtolower($payment['payment_status'] ?? 'pending');
                    $payBadge = 'badge-info';
                    if ($payStatus === 'completed' || $payStatus === 'success') {
                        $payBadge = 'badge-success';
                    } elseif ($payStatus === 'pending') {
                        $payBadge = 'badge-warning';
                    } elseif ($payStatus === 'failed' || $payStatus === 'cancelled' || $payStatus === 'refunded') {
                        $payBadge = 'badge-error';
                    }
                    ?>
                    <span class="badge <?php echo $payBadge; ?>" id="payment-status-badge">
                        <?php echo sanitizeInput(ucfirst($payment['payment_status'] ?? 'Pending')); ?>
                    </span>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', () => {
    const statusButtons = document.querySelectorAll('.btn-status-action');
    const statusBadge = document.getElementById('order-status-badge');
    const paymentBadge = document.getElementById('payment-status-badge');
    const orderId = <?php echo $orderId; ?>;
    
    // Read CSRF Token from meta
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    statusButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetStatus = btn.getAttribute('data-status');
            
            if (!confirm(`Are you sure you want to change the order status to "${targetStatus}"?`)) {
                return;
            }

            const formData = new FormData();
            formData.append('order_id', orderId);
            formData.append('status', targetStatus);
            if (csrfToken) {
                formData.append('csrf_token', csrfToken);
            }

            fetch('../../api/admin/orders.php', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showCrudAlert('success', data.message);
                    
                    // Update order status badge on screen
                    statusBadge.textContent = targetStatus;
                    
                    // Update badge style
                    const cleanStatus = targetStatus.toLowerCase();
                    let badgeClass = 'badge-info';
                    if (cleanStatus === 'delivered' || cleanStatus === 'approved' || cleanStatus === 'accepted' || cleanStatus === 'completed') {
                        badgeClass = 'badge-success';
                    } else if (cleanStatus === 'pending') {
                        badgeClass = 'badge-warning';
                    } else if (cleanStatus === 'declined' || cleanStatus === 'cancelled' || cleanStatus === 'rejected') {
                        badgeClass = 'badge-error';
                    }
                    
                    statusBadge.className = `badge ${badgeClass}`;
                    
                    // Dynamic payment badge update based on logic:
                    if (targetStatus === 'Delivered') {
                        paymentBadge.textContent = 'Completed';
                        paymentBadge.className = 'badge badge-success';
                    } else if (targetStatus === 'Cancelled' || targetStatus === 'Rejected') {
                        const isCOD = <?php echo ($order['payment_method'] === 'cod') ? 'true' : 'false'; ?>;
                        if (isCOD) {
                            paymentBadge.textContent = 'Cancelled';
                            paymentBadge.className = 'badge badge-error';
                        } else {
                            paymentBadge.textContent = 'Refunded';
                            paymentBadge.className = 'badge badge-error';
                        }
                    }
                } else {
                    showCrudAlert('error', data.message || 'Failed to update order status.');
                }
            })
            .catch(err => {
                console.error(err);
                showCrudAlert('error', 'A network error occurred. Please try again.');
            });
        });
    });
});
</script>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
