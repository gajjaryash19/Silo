<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';
require_once __DIR__ . '/../../server/helpers/utils.php';

// Force authentication
AuthMiddleware::requireAuth(false);

$userId = $_SESSION['user_id'];
$isAdmin = isset($_SESSION['is_admin']) && $_SESSION['is_admin'] == 1;
$orderId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

$order = null;
$items = [];
$customer = [];

if ($orderId > 0) {
    try {
        $db = getDatabaseConnection();
        
        // 1. Fetch Order details
        $orderStmt = $db->prepare("
            SELECT o.*, u.full_name, u.email, u.phone_number
            FROM orders o
            JOIN users u ON o.user_id = u.id
            WHERE o.order_id = :id
        ");
        $orderStmt->execute(['id' => $orderId]);
        $order = $orderStmt->fetch();

        // Security check: Only allow the owner of the order or an admin to view the invoice
        if ($order && ($order['user_id'] == $userId || $isAdmin)) {
            // 2. Fetch Order Items
            $itemsStmt = $db->prepare("
                SELECT oi.*, oi.price_per_item AS price, p.product_name, b.brand_name, pv.color, pv.storage_gb, pv.ram_gb
                FROM order_items oi
                JOIN product_variants pv ON oi.variant_id = pv.variant_id
                JOIN products p ON pv.product_id = p.product_id
                LEFT JOIN brands b ON p.brand_id = b.brand_id
                WHERE oi.order_id = :order_id
            ");
            $itemsStmt->execute(['order_id' => $orderId]);
            $items = $itemsStmt->fetchAll();
        } else {
            $order = null; // Deny access
        }
    } catch (PDOException $e) {
        error_log("Invoice load DB error: " . $e->getMessage());
    }
}

if (!$order) {
    // Unauthorized or invalid order
    echo "<h3>Unauthorized Access or Invoice Not Found</h3>";
    exit;
}

// Calculate subtotal
$subtotal = 0;
foreach ($items as $item) {
    $subtotal += $item['price'] * $item['quantity'];
}
$shippingCost = $order['total_amount'] - $subtotal;
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice #<?php echo $order['order_id']; ?> - The Mobile Store</title>
    <link rel="shortcut icon" href="../assets/media/logo/logo(1).png" type="image/x-icon">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&family=Google+Sans+Flex:ROND,opsz,wdth,wght@0..100,6..144,25..151,1..1000&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" />
    
    <style>
        :root {
            --text-primary: #0f172a;
            --text-secondary: #475569;
            --text-light: #94a3b8;
            --border-color: #e2e8f0;
            --bg-light: #f8fafc;
            --primary: #0B57D0;
        }

        body {
            margin: 0;
            padding: 40px;
            font-family: "Google Sans Flex", sans-serif;
            color: var(--text-primary);
            background-color: #f1f5f9;
        }

        .invoice-page {
            max-width: 800px;
            margin: 0 auto;
            background-color: #ffffff;
            padding: 40px;
            border-radius: 16px;
            box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
            border: 1px solid var(--border-color);
            position: relative;
        }

        /* Toolbar Actions */
        .invoice-toolbar {
            max-width: 800px;
            margin: 0 auto 20px auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .btn-action {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 20px;
            background-color: #ffffff;
            border: 1px solid var(--border-color);
            color: var(--text-secondary);
            text-decoration: none;
            border-radius: 50px;
            font-size: 0.9rem;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
        }

        .btn-action:hover {
            border-color: var(--primary);
            color: var(--primary);
            background-color: rgba(11, 87, 208, 0.02);
        }

        .btn-print {
            background-color: var(--primary);
            color: #ffffff;
            border-color: var(--primary);
        }

        .btn-print:hover {
            background-color: #1068d5;
            color: #ffffff;
        }

        /* Invoice Header */
        .invoice-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid var(--border-color);
            padding-bottom: 30px;
            margin-bottom: 30px;
        }

        .brand-details {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .brand-logo {
            height: 40px;
            width: auto;
        }

        .brand-name {
            font-size: 1.5rem;
            font-weight: 700;
            letter-spacing: -0.02em;
        }

        .brand-address {
            font-size: 0.85rem;
            color: var(--text-secondary);
            line-height: 1.5;
            margin-top: 10px;
            max-width: 250px;
        }

        .invoice-meta {
            text-align: right;
        }

        .invoice-title {
            font-size: 2rem;
            font-weight: 800;
            margin: 0 0 10px 0;
            color: var(--text-primary);
            letter-spacing: -0.03em;
        }

        .meta-list {
            list-style: none;
            padding: 0;
            margin: 0;
            font-size: 0.9rem;
            color: var(--text-secondary);
            line-height: 1.6;
        }

        .meta-list strong {
            color: var(--text-primary);
        }

        /* Billing Section */
        .billing-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-bottom: 40px;
        }

        .billing-title {
            font-size: 0.85rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--text-light);
            margin: 0 0 10px 0;
            font-weight: 600;
        }

        .billing-info {
            font-size: 0.95rem;
            line-height: 1.6;
        }

        .billing-info strong {
            color: var(--text-primary);
            font-size: 1.05rem;
        }

        .billing-info p {
            margin: 0;
            color: var(--text-secondary);
        }

        /* Items Table */
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
        }

        .items-table th {
            text-align: left;
            padding: 12px 16px;
            background-color: var(--bg-light);
            border-top: 1px solid var(--border-color);
            border-bottom: 1px solid var(--border-color);
            font-size: 0.85rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--text-secondary);
            font-weight: 600;
        }

        .items-table td {
            padding: 16px;
            border-bottom: 1px solid var(--border-color);
            font-size: 0.95rem;
            color: var(--text-secondary);
            line-height: 1.4;
        }

        .items-table td.item-desc {
            color: var(--text-primary);
        }

        .items-table td.item-desc strong {
            display: block;
            font-size: 1rem;
            margin-bottom: 4px;
        }

        .items-table td.text-right,
        .items-table th.text-right {
            text-align: right;
        }

        /* Summary Section */
        .summary-section {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 30px;
        }

        .summary-box {
            width: 300px;
        }

        .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            font-size: 0.95rem;
            color: var(--text-secondary);
        }

        .summary-row.total {
            font-size: 1.2rem;
            font-weight: 700;
            color: var(--text-primary);
            border-top: 2px solid var(--border-color);
            padding-top: 16px;
            margin-top: 10px;
        }

        .summary-row.total span:last-child {
            color: var(--primary);
        }

        /* Footer Note */
        .invoice-footer {
            border-top: 1px solid var(--border-color);
            padding-top: 30px;
            text-align: center;
            font-size: 0.85rem;
            color: var(--text-light);
            line-height: 1.5;
        }

        /* Print styles */
        @media print {
            body {
                background-color: #ffffff;
                padding: 0;
            }
            .invoice-page {
                border: none;
                box-shadow: none;
                padding: 0;
            }
            .invoice-toolbar {
                display: none;
            }
        }
    </style>
</head>
<body>

    <div class="invoice-toolbar">
        <a href="../user/profile.php" class="btn-action">
            <span class="material-symbols-rounded">arrow_back</span> Back to Orders
        </a>
        <button onclick="window.print();" class="btn-action btn-print">
            <span class="material-symbols-rounded">print</span> Print Invoice
        </button>
    </div>

    <div class="invoice-page">
        <!-- Header -->
        <div class="invoice-header">
            <div>
                <div class="brand-details">
                    <img src="../assets/media/logo/logo(2).png" alt="The Mobile Store Logo" class="brand-logo">
                    <span class="brand-name">The Mobile Store</span>
                </div>
                <div class="brand-address">
                    The Mobile Store Ltd.<br>
                    102 Flagship Blvd, Tech Park<br>
                    Mumbai, MH, 400001<br>
                    support@mobilestore.com
                </div>
            </div>
            
            <div class="invoice-meta">
                <h1 class="invoice-title">INVOICE</h1>
                <ul class="meta-list">
                    <li>Invoice No: <strong>#TMS-<?php echo $order['order_id']; ?></strong></li>
                    <li>Date: <strong><?php echo date('M d, Y', strtotime($order['order_date'])); ?></strong></li>
                    <li>Payment: <strong style="text-transform: uppercase;"><?php echo htmlspecialchars($order['payment_method']); ?></strong></li>
                    <li>Status: <strong>Paid</strong></li>
                </ul>
            </div>
        </div>

        <!-- Billing Info -->
        <div class="billing-section">
            <div>
                <h3 class="billing-title">Billed To</h3>
                <div class="billing-info">
                    <strong><?php echo sanitizeInput($order['full_name']); ?></strong>
                    <p><?php echo sanitizeInput($order['email']); ?></p>
                    <p>Phone: <?php echo sanitizeInput($order['phone_number']); ?></p>
                </div>
            </div>
            <div>
                <h3 class="billing-title">Shipped To</h3>
                <div class="billing-info">
                    <p><?php echo nl2br(sanitizeInput($order['shipping_address'])); ?></p>
                </div>
            </div>
        </div>

        <!-- Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th>Item Description</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($items as $item): ?>
                    <tr>
                        <td class="item-desc">
                            <strong><?php echo sanitizeInput($item['product_name']); ?></strong>
                            Brand: <?php echo sanitizeInput($item['brand_name']); ?> | Color: <?php echo sanitizeInput($item['color']); ?> | Storage: <?php echo $item['storage_gb']; ?>GB | RAM: <?php echo $item['ram_gb']; ?>GB
                        </td>
                        <td class="text-right">₹<?php echo number_format($item['price'], 2); ?></td>
                        <td class="text-right"><?php echo $item['quantity']; ?></td>
                        <td class="text-right">₹<?php echo number_format($item['price'] * $item['quantity'], 2); ?></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>

        <!-- Summary -->
        <div class="summary-section">
            <div class="summary-box">
                <div class="summary-row">
                    <span>Subtotal</span>
                    <span>₹<?php echo number_format($subtotal, 2); ?></span>
                </div>
                <div class="summary-row">
                    <span>Shipping Fee</span>
                    <span><?php echo ($shippingCost > 0) ? '₹' . number_format($shippingCost, 2) : 'Free'; ?></span>
                </div>
                <div class="summary-row total">
                    <span>Total Paid</span>
                    <span>₹<?php echo number_format($order['total_amount'], 2); ?></span>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div class="invoice-footer">
            <p>Thank you for shopping at The Mobile Store!</p>
            <p>This is a computer-generated document. No signature is required.</p>
        </div>
    </div>

</body>
</html>
