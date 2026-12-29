<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/core/bootstrap.php';
require_once dirname(__DIR__) . '/models/CommerceModel.php';

class OrderModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "
            SELECT o.order_id, o.user_id, o.order_date, o.total_amount, o.status,
                   o.shipping_address, o.payment_method,
                   u.full_name, u.email,
                   COUNT(oi.order_item_id) AS total_items,
                   (SELECT payment_status FROM payments p WHERE p.order_id = o.order_id ORDER BY p.payment_id DESC LIMIT 1) AS payment_status
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (u.full_name ILIKE :search1 OR u.email ILIKE :search2 OR o.order_id::text ILIKE :search3 OR o.shipping_address ILIKE :search4)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
            $params['search4'] = $term;
        }
        if (!empty($filters['status']) && strtolower($filters['status']) !== 'all') {
            $sql .= ' AND o.status = :status';
            $params['status'] = $filters['status'];
        }
        if (!empty($filters['user_id'])) {
            $sql .= ' AND o.user_id = :user_id';
            $params['user_id'] = (int)$filters['user_id'];
        }

        $sql .= ' GROUP BY o.order_id, u.full_name, u.email ORDER BY o.order_date DESC';

        if (!empty($filters['limit'])) {
            $sql .= ' LIMIT ' . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return array_map(fn($r) => [
            'order_id' => (int)$r['order_id'],
            'user_id' => (int)$r['user_id'],
            'order_date' => $r['order_date'],
            'total_amount' => (float)$r['total_amount'],
            'status' => $r['status'],
            'shipping_address' => $r['shipping_address'],
            'payment_method' => $r['payment_method'],
            'payment_status' => $r['payment_status'] ?? 'Pending',
            'full_name' => $r['full_name'] ?? '',
            'email' => $r['email'] ?? '',
            'total_items' => (int)$r['total_items'],
        ], $stmt->fetchAll());
    }

    public function findById(int $orderId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT o.*, u.full_name, u.email, u.phone_number
            FROM orders o
            JOIN users u ON o.user_id = u.id
            WHERE o.order_id = :id
        ');
        $stmt->execute(['id' => $orderId]);
        $order = $stmt->fetch();
        if (!$order) {
            return false;
        }

        $itemsStmt = $this->db->prepare('
            SELECT oi.order_item_id, oi.order_id, oi.variant_id, oi.quantity, oi.price_per_item,
                   pv.color, pv.storage_gb, pv.ram_gb, p.product_id, p.product_name, b.brand_name,
                   (SELECT image_url FROM product_color_images pci
                    WHERE pci.product_id = p.product_id AND pci.color = pv.color
                    ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) AS color_image,
                   (SELECT image_url FROM product_color_images pci2
                    WHERE pci2.product_id = p.product_id
                    ORDER BY pci2.is_thumbnail DESC, pci2.image_id ASC LIMIT 1) AS fallback_image
            FROM order_items oi
            JOIN product_variants pv ON oi.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            WHERE oi.order_id = :order_id
            ORDER BY oi.order_item_id ASC
        ');
        $itemsStmt->execute(['order_id' => $orderId]);
        $items = array_map(function ($it) {
            $img = $it['color_image'] ?: $it['fallback_image'];
            return [
                'order_item_id' => (int)$it['order_item_id'],
                'variant_id' => (int)$it['variant_id'],
                'product_id' => (int)$it['product_id'],
                'product_name' => $it['product_name'],
                'brand_name' => $it['brand_name'] ?? '',
                'color' => $it['color'] ?? '',
                'storage_gb' => $it['storage_gb'] !== null ? (int)$it['storage_gb'] : 0,
                'ram_gb' => $it['ram_gb'] !== null ? (int)$it['ram_gb'] : 0,
                'quantity' => (int)$it['quantity'],
                'price_per_item' => (float)$it['price_per_item'],
                'image_src' => resolveProductImageUrl($img),
            ];
        }, $itemsStmt->fetchAll());

        $payStmt = $this->db->prepare('
            SELECT p.*, pm.method_name
            FROM payments p
            LEFT JOIN payment_methods pm ON p.payment_method_id = pm.payment_method_id
            WHERE p.order_id = :id
            ORDER BY p.payment_id DESC LIMIT 1
        ');
        $payStmt->execute(['id' => $orderId]);
        $payment = $payStmt->fetch();

        $retStmt = $this->db->prepare('SELECT * FROM return_requests WHERE order_id = :id ORDER BY created_at DESC LIMIT 1');
        $retStmt->execute(['id' => $orderId]);
        $activeReturn = $retStmt->fetch() ?: null;

        $subtotal = 0.0;
        foreach ($items as $it) {
            $subtotal += $it['price_per_item'] * $it['quantity'];
        }
        $totalAmount = (float)$order['total_amount'];
        $discountAmount = (float)($order['discount_amount'] ?? 0);
        $shippingCost = isset($order['shipping_cost']) && $order['shipping_cost'] !== null
            ? (float)$order['shipping_cost']
            : max(0.0, $totalAmount - $subtotal + $discountAmount);
        $emiSummary = null;
        if (!empty($order['emi_summary'])) {
            $emiSummary = is_array($order['emi_summary'])
                ? $order['emi_summary']
                : (json_decode((string)$order['emi_summary'], true) ?: null);
        }
        $invoice = (new CommerceModel($this->db))->getInvoiceByOrderId($orderId) ?: null;

        $histStmt = $this->db->prepare('SELECT status, note, created_at FROM order_status_history WHERE order_id = :id ORDER BY created_at ASC, history_id ASC');
        $histStmt->execute(['id' => $orderId]);
        $statusHistory = $histStmt->fetchAll();

        $shipStmt = $this->db->prepare('SELECT carrier_name, tracking_number, tracking_url, estimated_delivery, shipment_status, shipped_at, delivered_at FROM shipments WHERE order_id = :id');
        $shipStmt->execute(['id' => $orderId]);
        $shipment = $shipStmt->fetch() ?: null;

        return [
            'order_id' => (int)$order['order_id'],
            'user_id' => (int)$order['user_id'],
            'full_name' => $order['full_name'],
            'email' => $order['email'],
            'phone_number' => $order['phone_number'] ?? '',
            'order_date' => $order['order_date'],
            'total_amount' => $totalAmount,
            'subtotal' => $subtotal,
            'discount_amount' => $discountAmount,
            'coupon_code' => $order['coupon_code'] ?? null,
            'shipping_cost' => $shippingCost,
            'gst_requested' => (bool)($order['gst_requested'] ?? false),
            'buyer_gstin' => $order['buyer_gstin'] ?? null,
            'buyer_business_name' => $order['buyer_business_name'] ?? null,
            'buyer_state_code' => $order['buyer_state_code'] ?? null,
            'emi_summary' => $emiSummary,
            'invoice' => $invoice,
            'status_history' => $statusHistory,
            'shipment' => $shipment,
            'status' => $order['status'],
            'shipping_address' => $order['shipping_address'],
            'payment_method' => $order['payment_method'],
            'payment_status' => $payment['payment_status'] ?? ($order['status'] === 'Delivered' ? 'Completed' : 'Pending'),
            'payment_method_name' => $payment['method_name'] ?? strtoupper($order['payment_method']),
            'items' => $items,
            'latest_return' => $activeReturn,
        ];
    }
}
