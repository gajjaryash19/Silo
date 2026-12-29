<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod('GET');
AuthMiddleware::requirePermission('reports.export');
$db = getDatabaseConnection();

$export = trim((string)($_GET['export'] ?? ''));

function streamCsv(string $filename, array $headers, array $rows): never
{
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Pragma: no-cache');
    $out = fopen('php://output', 'w');
    fputcsv($out, $headers);
    foreach ($rows as $row) {
        fputcsv($out, array_map('csvSafeCell', $row));
    }
    fclose($out);
    exit;
}

try {
    if ($export !== '') {
        $stamp = gmdate('Ymd');
        if ($export === 'orders') {
            $rows = $db->query('
                SELECT o.order_id, o.order_date, u.full_name, u.email, o.status,
                       o.payment_method, o.coupon_code, o.discount_amount, o.shipping_cost, o.total_amount,
                       o.buyer_gstin
                FROM orders o
                LEFT JOIN users u ON u.id = o.user_id
                ORDER BY o.order_date DESC
            ')->fetchAll(PDO::FETCH_NUM);
            streamCsv("silo-orders-{$stamp}.csv", ['Order ID', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Coupon', 'Discount', 'Shipping', 'Total', 'Buyer GSTIN'], $rows);
        }
        if ($export === 'inventory') {
            $rows = $db->query('
                SELECT pv.sku, p.product_name, b.brand_name, c.category_name, pv.color,
                       pv.ram_gb, pv.storage_gb, pv.price, pv.mrp, pv.stock_quantity,
                       pv.reserved_quantity, pv.low_stock_threshold
                FROM product_variants pv
                INNER JOIN products p ON p.product_id = pv.product_id
                LEFT JOIN brands b ON b.brand_id = p.brand_id
                LEFT JOIN categories c ON c.category_id = p.category_id
                ORDER BY p.product_name ASC, pv.variant_id ASC
            ')->fetchAll(PDO::FETCH_NUM);
            streamCsv("silo-inventory-{$stamp}.csv", ['SKU', 'Product', 'Brand', 'Category', 'Color', 'RAM GB', 'Storage GB', 'Price', 'MRP', 'Physical Stock', 'Reserved', 'Low Stock Threshold'], $rows);
        }
        if ($export === 'customers') {
            $rows = $db->query("
                SELECT u.id, u.full_name, u.email, u.phone_number,
                       COALESCE(r.role_name, 'Customer'), u.email_verified, u.phone_verified,
                       (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id),
                       (SELECT COALESCE(SUM(total_amount), 0) FROM orders o WHERE o.user_id = u.id AND o.status NOT IN ('Cancelled','Rejected','Returned')),
                       u.created_at
                FROM users u
                LEFT JOIN roles r ON r.role_id = u.role_id
                ORDER BY u.created_at DESC
            ")->fetchAll(PDO::FETCH_NUM);
            streamCsv("silo-customers-{$stamp}.csv", ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Email Verified', 'Phone Verified', 'Orders', 'Net Spend', 'Joined'], $rows);
        }
        if ($export === 'invoices') {
            $rows = $db->query('
                SELECT invoice_number, financial_year, order_id, invoice_date, buyer_name, buyer_gstin,
                       place_of_supply, tax_type, taxable_amount, cgst_amount, sgst_amount, igst_amount, total_amount
                FROM invoices
                ORDER BY invoice_date DESC
            ')->fetchAll(PDO::FETCH_NUM);
            streamCsv("silo-gst-invoices-{$stamp}.csv", ['Invoice Number', 'FY', 'Order ID', 'Date', 'Buyer', 'Buyer GSTIN', 'Place of Supply', 'Tax Type', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'], $rows);
        }
        jsonResponse(false, 'Unknown export type.', [], 400);
    }

    $byStatus = $db->query('
        SELECT status, COUNT(*) AS order_count, COALESCE(SUM(total_amount), 0) AS total_amount
        FROM orders
        GROUP BY status
        ORDER BY order_count DESC
    ')->fetchAll();

    $topProducts = $db->query("
        SELECT p.product_id, p.product_name, b.brand_name,
               COALESCE(SUM(oi.quantity), 0) AS units_sold,
               COALESCE(SUM(oi.quantity * oi.price_per_item), 0) AS revenue
        FROM order_items oi
        INNER JOIN orders o ON o.order_id = oi.order_id AND o.status NOT IN ('Cancelled','Rejected','Returned')
        INNER JOIN product_variants pv ON pv.variant_id = oi.variant_id
        INNER JOIN products p ON p.product_id = pv.product_id
        LEFT JOIN brands b ON b.brand_id = p.brand_id
        GROUP BY p.product_id, p.product_name, b.brand_name
        ORDER BY revenue DESC
        LIMIT 10
    ")->fetchAll();

    $summary = [
        'net_revenue' => (float)$db->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled','Rejected','Returned')")->fetchColumn(),
        'total_orders' => (int)$db->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'avg_order_value' => (float)$db->query("SELECT COALESCE(AVG(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled','Rejected','Returned')")->fetchColumn(),
        'total_customers' => (int)$db->query("SELECT COUNT(*) FROM users WHERE is_admin = FALSE")->fetchColumn(),
        'verified_emails' => (int)$db->query('SELECT COUNT(*) FROM users WHERE email_verified = TRUE')->fetchColumn(),
        'contact_messages' => (int)$db->query('SELECT COUNT(*) FROM contact_messages')->fetchColumn(),
        'gst_invoices' => (int)$db->query('SELECT COUNT(*) FROM invoices')->fetchColumn(),
    ];

    jsonResponse(true, 'Reports loaded.', [
        'summary' => $summary,
        'orders_by_status' => array_map(fn($r) => [
            'status' => $r['status'],
            'order_count' => (int)$r['order_count'],
            'total_amount' => (float)$r['total_amount'],
        ], $byStatus),
        'top_products' => array_map(fn($r) => [
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'brand_name' => $r['brand_name'] ?? '',
            'units_sold' => (int)$r['units_sold'],
            'revenue' => (float)$r['revenue'],
        ], $topProducts),
    ]);
} catch (PDOException $e) {
    error_log('Admin reports error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load reports.', [], 500);
}
