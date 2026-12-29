<?php
declare(strict_types=1);

class OrderDao extends BaseDao
{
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

    public function findDetail(int $orderId): array|false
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

        $invoice = (new CommerceDao($this->db))->getInvoiceByOrderId($orderId) ?: null;
        $statusHistory = $this->getStatusHistory($orderId);
        $shipment = $this->getShipment($orderId);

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

    public function ensureDefaultPaymentMethods(): void
    {
        $this->db->exec("
            INSERT INTO payment_methods (payment_method_id, method_name, is_enabled) VALUES
                (1, 'Cash On Delivery', TRUE),
                (2, 'Credit Card', TRUE),
                (3, 'UPI', TRUE)
            ON CONFLICT (payment_method_id) DO NOTHING
        ");
    }

    public function createOrder(array $orderData): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO orders (
                user_id, total_amount, status, shipping_address, payment_method,
                coupon_code, discount_amount, shipping_cost,
                gst_requested, buyer_gstin, buyer_business_name, buyer_state_code,
                emi_plan_id, emi_summary
            ) VALUES (
                :uid, :total, :status, :address, :method,
                NULLIF(:ccode, \'\'), :disc, :ship,
                :greq, NULLIF(:bgstin, \'\'), NULLIF(:bbiz, \'\'), NULLIF(:bstate, \'\'),
                :epid, :esum::jsonb
            )
            RETURNING order_id
        ');
        $stmt->bindValue('uid', $orderData['user_id'], PDO::PARAM_INT);
        $stmt->bindValue('total', $orderData['total_amount']);
        $stmt->bindValue('status', $orderData['status']);
        $stmt->bindValue('address', $orderData['shipping_address']);
        $stmt->bindValue('method', $orderData['payment_method']);
        $stmt->bindValue('ccode', $orderData['coupon_code']);
        $stmt->bindValue('disc', $orderData['discount_amount']);
        $stmt->bindValue('ship', $orderData['shipping_cost']);
        $stmt->bindValue('greq', $orderData['gst_requested'], PDO::PARAM_BOOL);
        $stmt->bindValue('bgstin', $orderData['buyer_gstin']);
        $stmt->bindValue('bbiz', $orderData['buyer_business_name']);
        $stmt->bindValue('bstate', $orderData['buyer_state_code']);
        $stmt->bindValue('epid', $orderData['emi_plan_id'], $orderData['emi_plan_id'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue('esum', $orderData['emi_summary_json'], $orderData['emi_summary_json'] === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->execute();
        return (int)$stmt->fetchColumn();
    }

    public function addOrderItem(int $orderId, int $variantId, int $quantity, float $price): void
    {
        $this->db->prepare('INSERT INTO order_items (order_id, variant_id, quantity, price_per_item) VALUES (:oid, :vid, :qty, :price)')
            ->execute(['oid' => $orderId, 'vid' => $variantId, 'qty' => $quantity, 'price' => $price]);
    }

    public function addPayment(int $orderId, int $paymentMethodId, float $amount, string $status): void
    {
        $this->db->prepare('INSERT INTO payments (order_id, payment_method_id, amount, payment_status) VALUES (:oid, :pmid, :amount, :status)')
            ->execute(['oid' => $orderId, 'pmid' => $paymentMethodId, 'amount' => $amount, 'status' => $status]);
    }

    public function updatePaymentStatus(int $orderId, string $status): void
    {
        $this->db->prepare('UPDATE payments SET payment_status = :ps WHERE order_id = :id')
            ->execute(['ps' => $status, 'id' => $orderId]);
    }

    public function findForUpdate(int $orderId): array|false
    {
        $stmt = $this->db->prepare('SELECT user_id, status, payment_method FROM orders WHERE order_id = :id FOR UPDATE');
        $stmt->execute(['id' => $orderId]);
        return $stmt->fetch();
    }

    public function findOwnerId(int $orderId): ?int
    {
        $stmt = $this->db->prepare('SELECT user_id FROM orders WHERE order_id = :id');
        $stmt->execute(['id' => $orderId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (int)$val : null;
    }

    public function findStatusForUser(int $orderId, int $userId): ?string
    {
        $stmt = $this->db->prepare('SELECT status FROM orders WHERE order_id = :oid AND user_id = :uid');
        $stmt->execute(['oid' => $orderId, 'uid' => $userId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (string)$val : null;
    }

    public function findForTracking(int $orderId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT o.order_id, o.user_id, o.order_date, o.total_amount, o.status, o.payment_method, u.email
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id
            WHERE o.order_id = :oid
        ');
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetch();
    }

    public function findForInvoice(int $orderId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT o.*, u.full_name, u.email
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id
            WHERE o.order_id = :oid
        ');
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetch();
    }

    public function getItemsWithTaxMeta(int $orderId, float $defaultRate): array
    {
        $stmt = $this->db->prepare('
            SELECT oi.*, pv.color, pv.ram_gb, pv.storage_gb,
                   p.product_name,
                   COALESCE(p.hsn_code, c.hsn_code, \'8517\') AS hsn_code,
                   COALESCE(p.gst_rate, c.gst_rate, :default_rate) AS gst_rate
            FROM order_items oi
            INNER JOIN product_variants pv ON pv.variant_id = oi.variant_id
            INNER JOIN products p ON p.product_id = pv.product_id
            LEFT JOIN categories c ON c.category_id = p.category_id
            WHERE oi.order_id = :oid
            ORDER BY oi.order_item_id ASC
        ');
        $stmt->execute(['oid' => $orderId, 'default_rate' => $defaultRate]);
        return $stmt->fetchAll();
    }

    public function updateStatus(int $orderId, string $status): void
    {
        $this->db->prepare('UPDATE orders SET status = :status WHERE order_id = :id')
            ->execute(['status' => $status, 'id' => $orderId]);
    }

    public function addStatusHistory(int $orderId, string $status, string $note, ?int $changedBy): void
    {
        $this->db->prepare('INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (:oid, :st, :note, :actor)')
            ->execute(['oid' => $orderId, 'st' => $status, 'note' => $note, 'actor' => $changedBy]);
    }

    public function getStatusHistory(int $orderId): array
    {
        $stmt = $this->db->prepare('SELECT status, note, created_at FROM order_status_history WHERE order_id = :oid ORDER BY created_at ASC, history_id ASC');
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetchAll();
    }

    public function getShipment(int $orderId): ?array
    {
        $stmt = $this->db->prepare('SELECT carrier_name, tracking_number, tracking_url, estimated_delivery, shipment_status, shipped_at, delivered_at FROM shipments WHERE order_id = :oid');
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetch() ?: null;
    }

    public function upsertShipment(int $orderId, string $carrier, string $trackingNo, string $trackingUrl, ?string $eta, string $status): void
    {
        $this->db->prepare('
            INSERT INTO shipments (order_id, carrier_name, tracking_number, tracking_url, estimated_delivery, shipment_status, shipped_at)
            VALUES (:oid, :carrier, NULLIF(:tnum, \'\'), NULLIF(:turl, \'\'), :eta, :sst, CURRENT_TIMESTAMP)
            ON CONFLICT (order_id) DO UPDATE SET
                carrier_name = EXCLUDED.carrier_name,
                tracking_number = EXCLUDED.tracking_number,
                tracking_url = EXCLUDED.tracking_url,
                estimated_delivery = EXCLUDED.estimated_delivery,
                shipment_status = EXCLUDED.shipment_status,
                shipped_at = COALESCE(shipments.shipped_at, CURRENT_TIMESTAMP),
                delivered_at = CASE WHEN EXCLUDED.shipment_status = \'Delivered\' THEN CURRENT_TIMESTAMP ELSE shipments.delivered_at END
        ')->execute([
            'oid' => $orderId,
            'carrier' => $carrier,
            'tnum' => $trackingNo,
            'turl' => $trackingUrl,
            'eta' => $eta,
            'sst' => $status,
        ]);
    }

    public function findPincode(string $pincode): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM pincode_serviceability WHERE pincode = :pin');
        $stmt->execute(['pin' => $pincode]);
        return $stmt->fetch();
    }

    public function countAll(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM orders')->fetchColumn();
    }

    public function getNetRevenue(): float
    {
        return (float)$this->db->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled', 'Rejected', 'Returned')")->fetchColumn();
    }

    public function getAvgOrderValue(): float
    {
        return (float)$this->db->query("SELECT COALESCE(AVG(total_amount), 0) FROM orders WHERE status NOT IN ('Cancelled','Rejected','Returned')")->fetchColumn();
    }

    public function getOrdersByStatusReport(): array
    {
        return array_map(fn($r) => [
            'status' => $r['status'],
            'order_count' => (int)$r['order_count'],
            'total_amount' => (float)$r['total_amount'],
        ], $this->db->query('
            SELECT status, COUNT(*) AS order_count, COALESCE(SUM(total_amount), 0) AS total_amount
            FROM orders
            GROUP BY status
            ORDER BY order_count DESC
        ')->fetchAll());
    }

    public function getTopProductsReport(int $limit = 10): array
    {
        $stmt = $this->db->prepare("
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
            LIMIT :lim
        ");
        $stmt->bindValue('lim', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return array_map(fn($r) => [
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'brand_name' => $r['brand_name'] ?? '',
            'units_sold' => (int)$r['units_sold'],
            'revenue' => (float)$r['revenue'],
        ], $stmt->fetchAll());
    }

    public function getOrderReportRows(): array
    {
        return $this->db->query('
            SELECT o.order_id, o.order_date, u.full_name, u.email, o.status,
                   o.payment_method, o.coupon_code, o.discount_amount, o.shipping_cost, o.total_amount,
                   o.buyer_gstin
            FROM orders o
            LEFT JOIN users u ON u.id = o.user_id
            ORDER BY o.order_date DESC
        ')->fetchAll(PDO::FETCH_NUM);
    }

    public function getUninvoicedOrderIds(string $direction = 'DESC'): array
    {
        $dir = strtoupper($direction) === 'ASC' ? 'ASC' : 'DESC';
        return array_map('intval', $this->db->query("
            SELECT o.order_id FROM orders o
            LEFT JOIN invoices i ON i.order_id = o.order_id
            WHERE i.invoice_id IS NULL
            ORDER BY o.order_id {$dir}
        ")->fetchAll(PDO::FETCH_COLUMN));
    }
}
