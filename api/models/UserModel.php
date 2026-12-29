<?php
require_once dirname(__DIR__) . '/config/database.php';

class UserModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAll(array $filters = []): array
    {
        $sql = '
            SELECT u.id, u.full_name, u.email, u.phone_number, u.role_id, u.is_admin, u.is_active, u.created_at,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name,
                   (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
                   (SELECT COALESCE(SUM(CASE WHEN o.status NOT IN (\'Cancelled\', \'Rejected\') THEN o.total_amount ELSE 0 END), 0)
                    FROM orders o WHERE o.user_id = u.id) AS total_spent
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE 1=1
        ';
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (u.full_name ILIKE :search1 OR u.email ILIKE :search2 OR u.phone_number ILIKE :search3)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
        }
        if (!empty($filters['role_key']) && $filters['role_key'] !== 'all') {
            $sql .= ' AND COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) = :role_key';
            $params['role_key'] = $filters['role_key'];
        }

        $sql .= ' ORDER BY u.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return array_map(fn($u) => [
            'id' => (int)$u['id'],
            'full_name' => $u['full_name'],
            'email' => $u['email'],
            'phone_number' => $u['phone_number'] ?? '',
            'role_id' => $u['role_id'] !== null ? (int)$u['role_id'] : null,
            'role_key' => $u['role_key'],
            'role_name' => $u['role_name'],
            'is_admin' => $u['role_key'] === 'admin',
            'is_active' => (bool)($u['is_active'] ?? true),
            'order_count' => (int)$u['order_count'],
            'total_spent' => (float)$u['total_spent'],
            'created_at' => $u['created_at'],
        ], $stmt->fetchAll());
    }

    public function findDetail(int $userId): array|false
    {
        $stmt = $this->db->prepare('
            SELECT u.id, u.full_name, u.email, u.phone_number, u.address, u.role_id, u.is_admin, u.is_active, u.created_at,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE u.id = :id
        ');
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();
        if (!$user) {
            return false;
        }

        $statsStmt = $this->db->prepare("
            SELECT COUNT(*) AS total_orders,
                   COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Rejected') THEN total_amount ELSE 0 END), 0) AS total_spent
            FROM orders WHERE user_id = :id
        ");
        $statsStmt->execute(['id' => $userId]);
        $stats = $statsStmt->fetch();

        $wishCountStmt = $this->db->prepare('SELECT COUNT(*) FROM wishlist WHERE user_id = :id');
        $wishCountStmt->execute(['id' => $userId]);

        $revCountStmt = $this->db->prepare('SELECT COUNT(*) FROM reviews WHERE user_id = :id');
        $revCountStmt->execute(['id' => $userId]);

        $ordersStmt = $this->db->prepare('SELECT * FROM orders WHERE user_id = :id ORDER BY order_date DESC LIMIT 20');
        $ordersStmt->execute(['id' => $userId]);
        $orders = array_map(fn($o) => [
            'order_id' => (int)$o['order_id'],
            'order_date' => $o['order_date'],
            'total_amount' => (float)$o['total_amount'],
            'status' => $o['status'],
            'payment_method' => $o['payment_method'],
        ], $ordersStmt->fetchAll());

        $reviewsStmt = $this->db->prepare('
            SELECT r.*, p.product_name
            FROM reviews r
            JOIN products p ON r.product_id = p.product_id
            WHERE r.user_id = :id
            ORDER BY r.created_at DESC LIMIT 20
        ');
        $reviewsStmt->execute(['id' => $userId]);
        $reviews = array_map(fn($r) => [
            'review_id' => (int)$r['review_id'],
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'rating' => (int)$r['rating'],
            'comment' => $r['comment'] ?? '',
            'status' => $r['status'],
            'created_at' => $r['created_at'],
        ], $reviewsStmt->fetchAll());

        $wishStmt = $this->db->prepare('
            SELECT w.*, p.product_name
            FROM wishlist w
            JOIN products p ON w.product_id = p.product_id
            WHERE w.user_id = :id
            ORDER BY w.added_at DESC LIMIT 20
        ');
        $wishStmt->execute(['id' => $userId]);
        $wishlist = array_map(fn($w) => [
            'wishlist_item_id' => (int)$w['wishlist_item_id'],
            'product_id' => (int)$w['product_id'],
            'product_name' => $w['product_name'],
            'added_at' => $w['added_at'],
        ], $wishStmt->fetchAll());

        return [
            'user' => [
                'id' => (int)$user['id'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'phone_number' => $user['phone_number'] ?? '',
                'address' => $user['address'] ?? '',
                'role_id' => $user['role_id'] !== null ? (int)$user['role_id'] : null,
                'role_key' => $user['role_key'],
                'role_name' => $user['role_name'],
                'is_admin' => $user['role_key'] === 'admin',
                'is_active' => (bool)($user['is_active'] ?? true),
                'created_at' => $user['created_at'],
            ],
            'stats' => [
                'total_orders' => (int)$stats['total_orders'],
                'total_spent' => (float)$stats['total_spent'],
                'wishlist_count' => (int)$wishCountStmt->fetchColumn(),
                'reviews_count' => (int)$revCountStmt->fetchColumn(),
            ],
            'orders' => $orders,
            'reviews' => $reviews,
            'wishlist' => $wishlist,
        ];
    }

    public function updateRole(int $userId, string $roleKey): array|false
    {
        $roleStmt = $this->db->prepare('SELECT role_id, role_key, role_name FROM roles WHERE role_key = :key AND role_key != \'guest\'');
        $roleStmt->execute(['key' => $roleKey]);
        $role = $roleStmt->fetch();
        if (!$role) {
            return false;
        }

        $isAdmin = $role['role_key'] === 'admin';
        $stmt = $this->db->prepare('UPDATE users SET role_id = :rid, is_admin = :is_admin WHERE id = :id');
        $stmt->bindValue('rid', (int)$role['role_id'], PDO::PARAM_INT);
        $stmt->bindValue('is_admin', $isAdmin, PDO::PARAM_BOOL);
        $stmt->bindValue('id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        return [
            'role_id' => (int)$role['role_id'],
            'role_key' => $role['role_key'],
            'role_name' => $role['role_name'],
            'is_admin' => $isAdmin,
        ];
    }

    public function updateActiveStatus(int $userId, bool $isActive): bool
    {
        $stmt = $this->db->prepare('UPDATE users SET is_active = :active WHERE id = :id');
        $stmt->bindValue('active', $isActive, PDO::PARAM_BOOL);
        $stmt->bindValue('id', $userId, PDO::PARAM_INT);
        return $stmt->execute();
    }

    public function createStaffUser(
        string $fullName,
        string $email,
        string $password,
        string $roleKey,
        ?string $phone = null
    ): int {
        $roleStmt = $this->db->prepare('SELECT role_id, role_key FROM roles WHERE role_key = :key AND role_key IN (\'admin\', \'product_manager\', \'order_support_staff\')');
        $roleStmt->execute(['key' => $roleKey]);
        $role = $roleStmt->fetch();
        if (!$role) {
            throw new InvalidArgumentException('Invalid staff role.');
        }

        $stmt = $this->db->prepare('
            INSERT INTO users (full_name, email, password, phone_number, role_id, is_admin, is_active)
            VALUES (:full_name, :email, :password, NULLIF(:phone, \'\'), :role_id, :is_admin, TRUE)
            RETURNING id
        ');
        $stmt->bindValue('full_name', $fullName);
        $stmt->bindValue('email', strtolower($email));
        $stmt->bindValue('password', password_hash($password, PASSWORD_DEFAULT));
        $stmt->bindValue('phone', $phone ?? '');
        $stmt->bindValue('role_id', (int)$role['role_id'], PDO::PARAM_INT);
        $stmt->bindValue('is_admin', $role['role_key'] === 'admin', PDO::PARAM_BOOL);
        $stmt->execute();
        return (int)$stmt->fetchColumn();
    }

    public function updateAdminStatus(int $userId, bool $isAdmin): bool
    {
        return (bool)$this->updateRole($userId, $isAdmin ? 'admin' : 'customer');
    }
}
