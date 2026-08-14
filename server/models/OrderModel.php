<?php
require_once dirname(__DIR__) . '/config/database.php';

class OrderModel
{
    private $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = "
            SELECT o.*, u.full_name, u.email,
                   COUNT(oi.item_id) as total_items
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= " AND (u.full_name LIKE :search OR u.email LIKE :search OR o.order_id LIKE :search OR o.shipping_city LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        if (!empty($filters['status'])) {
            $sql .= " AND o.status = :status";
            $params['status'] = $filters['status'];
        }

        if (!empty($filters['user_id'])) {
            $sql .= " AND o.user_id = :user_id";
            $params['user_id'] = $filters['user_id'];
        }

        $sql .= " GROUP BY o.order_id ORDER BY o.created_at DESC";

        if (!empty($filters['limit'])) {
            $sql .= " LIMIT " . (int)$filters['limit'];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findById(int $id): array|false
    {
        $stmt = $this->db->prepare("
            SELECT o.*, u.full_name, u.email
            FROM orders o
            LEFT JOIN users u ON o.user_id = u.id
            WHERE o.order_id = :id
        ");
        $stmt->execute(['id' => $id]);
        $order = $stmt->fetch();

        if (!$order) {
            return false;
        }

        $itemsStmt = $this->db->prepare("
            SELECT oi.*, pv.ram, pv.storage, pv.color, p.product_name,
                   (SELECT image_url FROM product_color_images pci WHERE pci.product_id = p.product_id ORDER BY is_thumbnail DESC LIMIT 1) as image_url
            FROM order_items oi
            JOIN product_variants pv ON oi.variant_id = pv.variant_id
            JOIN products p ON pv.product_id = p.product_id
            WHERE oi.order_id = :id
        ");
        $itemsStmt->execute(['id' => $id]);
        $order['items'] = $itemsStmt->fetchAll();

        return $order;
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        $stmt = $this->db->prepare('UPDATE orders SET status = ? WHERE order_id = ?');
        return $stmt->execute([$status, $orderId]);
    }
}
