<?php
$pageTitle = "Order Details";
$pageName = "Orders";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$orderId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($orderId <= 0) {
    header("Location: index.php");
    exit;
}
try {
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
    $payStmt = $db->prepare("
        SELECT p.*, pm.method_name
        FROM payments p
        JOIN payment_methods pm ON p.payment_method_id = pm.payment_method_id
        WHERE p.order_id = :order_id
        LIMIT 1
    ");
    $payStmt->execute(['order_id' => $orderId]);
    $payment = $payStmt->fetch();
    $retStmt = $db->prepare("SELECT * FROM return_requests WHERE order_id = :order_id ORDER BY created_at DESC LIMIT 1");
    $retStmt->execute(['order_id' => $orderId]);
    $returnReq = $retStmt->fetch();
} catch (PDOException $e) {
    error_log("Order details load error: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Order
        <p class="admin-page-desc">Placed on <?php echo date('M d, Y H:i', strtotime($order['order_date'])); ?></p>
    </div>
    <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap;">
        <a href="../../checkout/invoice.php?id=<?php echo $order['order_id']; ?>" target="_blank" class="admin-btn admin-btn-primary">
            <span class="material-symbols-rounded">receipt_long</span> View Invoice
        </a>
        <a href="index.php" class="admin-btn admin-btn-secondary">
            <span class="material-symbols-rounded">arrow_back</span> Back to Orders
        </a>
    </div>
</div>
<div id="alert-container"></div>
<?php if ($returnReq): ?>
<div class="admin-card" style="background-color: #fff4e5; border-color: #ffe0b2; margin-bottom: 1.5rem;">
    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
        <div>
            <h3 style="margin: 0 0 0.25rem 0; font-size: 1.1rem; color: #b76e00; display: flex; align-items: center; gap: 6px;">
                <span class="material-symbols-rounded">assignment_return</span> Return Request: <?php echo sanitizeInput($returnReq['status']); ?>
            </h3>
            <p style="margin: 0; font-size: 0.9rem; color: #5c3b00;">
                Reason: <strong><?php echo sanitizeInput($returnReq['reason']); ?></strong>
                <?php if ($returnReq['comments']): ?>
                    | Comments: "<?php echo sanitizeInput($returnReq['comments']); ?>"
                <?php endif; ?>
            </p>
        </div>
        <a href="../returns/index.php?status=all" class="admin-btn admin-btn-primary" style="background-color: #b76e00; border-color: #b76e00;">
            <span class="material-symbols-rounded">open_in_new</span> Manage Return
        </a>
    </div>
</div>
<?php endif; ?>
<div class="details-layout" style="grid-template-columns: 2fr 1fr;">
    <div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">shopping_bag</span> Ordered Items
            </h2>
            <div class="admin-table-wrapper">
                <table class="admin-table">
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
                                        <img src="../../assets/media/products/<?php echo sanitizeInput($item['image_url']); ?>" alt="Thumb" style="width: 48px; height: 48px; object-fit: contain; background-color: #f8fafc; border-radius: 8px; padding: 4px; border: 1px solid rgba(0,0,0,0.06);">
                                    <?php else: ?>
                                        <div style="width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; border-radius: 8px; border: 1px solid rgba(0,0,0,0.06);">
                                            <span class="material-symbols-rounded" style="color: var(--text-secondary-color);">smartphone</span>
                                        </div>
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <strong style="font-weight: 500;"><?php echo sanitizeInput($item['product_name']); ?></strong>
                                    <div style="font-size: 0.8rem; color: var(--text-secondary-color); margin-top: 0.2rem;">
                                        Color: <?php echo sanitizeInput($item['color']); ?> |
                                        Storage: <?php echo $item['storage_gb']; ?>GB |
                                        RAM: <?php echo $item['ram_gb']; ?>GB
                                    </div>
                                </td>
                                <td>â‚¹<?php echo number_format($item['price_per_item'], 2); ?></td>
                                <td><?php echo $item['quantity']; ?></td>
                                <td style="text-align: right; font-weight: 600;">â‚¹<?php echo number_format($itemTotal, 2); ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">person</span> Customer Information
            </h2>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
                <div class="admin-info-item">
                    <label>Full Name</label>
                    <a href="../users/user-details.php?id=<?php echo $order['user_id']; ?>" style="color: var(--primary-color); text-decoration: none; font-weight: 500;">
                        <?php echo sanitizeInput($order['full_name']); ?>
                        <span class="material-symbols-rounded" style="font-size: 0.9rem; vertical-align: middle;">open_in_new</span>
                    </a>
                </div>
                <div class="admin-info-item">
                    <label>Email Address</label>
                    <span><?php echo sanitizeInput($order['email']); ?></span>
                </div>
                <div class="admin-info-item" style="grid-column: span 2;">
                    <label>Phone Number</label>
                    <span><?php echo sanitizeInput($order['phone_number'] ?: 'Not Provided'); ?></span>
                </div>
                <div class="admin-info-item" style="grid-column: span 2;">
                    <label>Shipping / Delivery Address</label>
                    <div class="address-box">
                        <?php echo nl2br(sanitizeInput($order['shipping_address'])); ?>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">track_changes</span> Order Status
            </h2>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
                <span style="font-size: 0.9rem; color: var(--text-secondary-color); font-weight: 500;">Current Status</span>
                <?php
                $status = strtolower($order['status']);
                $badgeClass = getStatusBadgeClass($order['status']);
                ?>
                <span class="admin-badge <?php echo $badgeClass; ?>" id="order-status-badge" style="font-size: 0.85rem; padding: 0.35rem 0.85rem;">
                    <?php echo sanitizeInput($order['status']); ?>
                </span>
            </div>
            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.06); margin: 1rem 0;">
            <?php
            $hasActiveReturn = ($returnReq && in_array($returnReq['status'], ['Requested', 'Approved', 'Processing', 'Completed']));
            $isOrderFinalOrReturned = in_array(strtolower($order['status']), ['returned', 'return processing', 'cancelled', 'rejected']);
            $isLocked = ($hasActiveReturn || $isOrderFinalOrReturned);
            ?>
            <?php if ($isLocked): ?>
                <div style="background-color: #fff4e5; border: 1px solid #ffe0b2; color: #b76e00; padding: 0.85rem 1rem; border-radius: 8px; font-size: 0.85rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 8px; font-weight: 500;">
                    <span class="material-symbols-rounded" style="font-size: 1.2rem;">lock</span>
                    <span>Order status changes are locked while return processing is active or for completed/returned orders.</span>
                </div>
            <?php endif; ?>
            <label style="display: block; font-size: 0.8rem; color: var(--text-secondary-color); margin-bottom: 0.75rem; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase;">Update Order Status</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                <button type="button" class="btn-action-sm btn-status-action" data-status="Accepted" style="justify-content: center; background-color: #e6f4ea; color: #137333; border-color: #ceead6;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">check_circle</span> Accept
                </button>
                <button type="button" class="btn-action-sm btn-status-action" data-status="Rejected" style="justify-content: center; background-color: #fce8e6; color: #c5221f; border-color: #fad2cf;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">block</span> Reject
                </button>
                <button type="button" class="btn-action-sm btn-status-action" data-status="Shipping" style="justify-content: center; background-color: #f3e5f5; color: #7b1fa2; border-color: #e1bee7;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">local_shipping</span> Ship
                </button>
                <button type="button" class="btn-action-sm btn-status-action" data-status="Out for Delivery" style="justify-content: center; background-color: #fef7e0; color: #b06000; border-color: #feefc3;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">delivery_dining</span> Out Delivery
                </button>
                <button type="button" class="btn-action-sm btn-status-action" data-status="Delivered" style="grid-column: span 2; justify-content: center; background-color: #e6f4ea; color: #137333; border-color: #137333;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">task_alt</span> Mark as Delivered
                </button>
                <button type="button" class="btn-action-sm btn-status-action" data-status="Cancelled" style="grid-column: span 2; justify-content: center; background-color: #f1f3f4; color: #5f6368;" <?php if ($isLocked) echo 'disabled style="opacity:0.4; cursor:not-allowed; pointer-events:none;"'; ?>>
                    <span class="material-symbols-rounded" style="font-size: 1rem;">cancel</span> Cancel Order
                </button>
            </div>
        </div>
        <div class="admin-card">
            <h2 class="admin-card-title">
                <span class="material-symbols-rounded">payments</span> Payment Details
            </h2>
            <div style="display: flex; flex-direction: column; gap: 1rem;">
                <div class="admin-info-item" style="display: flex; justify-content: space-between;">
                    <label>Method</label>
                    <strong><?php echo sanitizeInput($payment['method_name'] ?? strtoupper($order['payment_method'])); ?></strong>
                </div>
                <div class="admin-info-item" style="display: flex; justify-content: space-between;">
                    <label>Amount Paid</label>
                    <span style="font-weight: 600;">â‚¹<?php echo number_format($order['total_amount'], 2); ?></span>
                </div>
                <div class="admin-info-item" style="display: flex; justify-content: space-between; align-items: center;">
                    <label>Payment Status</label>
                    <?php
                    $payStatus = strtolower($payment['payment_status'] ?? 'pending');
                    $payBadge = 'admin-badge-info';
                    if ($payStatus === 'completed' || $payStatus === 'success') {
                        $payBadge = 'admin-badge-success';
                    } elseif ($payStatus === 'pending') {
                        $payBadge = 'admin-badge-warning';
                    } elseif ($payStatus === 'failed' || $payStatus === 'cancelled' || $payStatus === 'refunded') {
                        $payBadge = 'admin-badge-danger';
                    }
                    ?>
                    <span class="admin-badge <?php echo $payBadge; ?>" id="payment-status-badge">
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
            fetch('../../../../server/api/admin/orders.php', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    if (typeof showCrudAlert === 'function') {
                        showCrudAlert('success', data.message);
                    }
                    statusBadge.textContent = targetStatus;
                    const cleanStatus = targetStatus.toLowerCase();
                    let badgeClass = 'admin-badge-info';
                    if (['delivered', 'approved', 'accepted', 'completed'].includes(cleanStatus)) {
                        badgeClass = 'admin-badge-success';
                    } else if (cleanStatus === 'pending') {
                        badgeClass = 'admin-badge-warning';
                    } else if (['declined', 'cancelled', 'rejected'].includes(cleanStatus)) {
                        badgeClass = 'admin-badge-danger';
                    }
                    statusBadge.className = `admin-badge ${badgeClass}`;
                    if (targetStatus === 'Delivered') {
                        paymentBadge.textContent = 'Completed';
                        paymentBadge.className = 'admin-badge admin-badge-success';
                    } else if (targetStatus === 'Cancelled' || targetStatus === 'Rejected') {
                        const isCOD = <?php echo ($order['payment_method'] === 'cod') ? 'true' : 'false'; ?>;
                        if (isCOD) {
                            paymentBadge.textContent = 'Cancelled';
                            paymentBadge.className = 'admin-badge admin-badge-danger';
                        } else {
                            paymentBadge.textContent = 'Refunded';
                            paymentBadge.className = 'admin-badge admin-badge-danger';
                        }
                    }
                } else {
                    if (typeof showCrudAlert === 'function') {
                        showCrudAlert('error', data.message || 'Failed to update order status.');
                    }
                }
            })
            .catch(err => {
                console.error(err);
                if (typeof showCrudAlert === 'function') {
                    showCrudAlert('error', 'A network error occurred. Please try again.');
                }
            });
        });
    });
});
</script>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
