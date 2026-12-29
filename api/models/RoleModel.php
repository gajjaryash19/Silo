<?php
require_once dirname(__DIR__) . '/config/database.php';

class RoleModel
{
    private PDO $db;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }

    public function getAllRoles(): array
    {
        $roles = $this->db->query('
            SELECT r.role_id, r.role_key, r.role_name, r.description, r.is_system,
                   (SELECT COUNT(*) FROM users u WHERE u.role_id = r.role_id) AS user_count
            FROM roles r
            ORDER BY r.role_id ASC
        ')->fetchAll();

        $permRows = $this->db->query('
            SELECT rp.role_id, p.permission_key, p.module, p.description
            FROM role_permissions rp
            INNER JOIN permissions p ON p.permission_id = rp.permission_id
            ORDER BY p.module ASC, p.permission_key ASC
        ')->fetchAll();

        $byRole = [];
        foreach ($permRows as $row) {
            $byRole[(int)$row['role_id']][] = $row['permission_key'];
        }

        return array_map(fn($r) => [
            'role_id' => (int)$r['role_id'],
            'role_key' => $r['role_key'],
            'role_name' => $r['role_name'],
            'description' => $r['description'] ?? '',
            'is_system' => (bool)$r['is_system'],
            'user_count' => (int)$r['user_count'],
            'permissions' => $byRole[(int)$r['role_id']] ?? [],
        ], $roles);
    }

    public function getAllPermissions(): array
    {
        return $this->db->query('
            SELECT permission_id, permission_key, module, description
            FROM permissions
            ORDER BY module ASC, permission_key ASC
        ')->fetchAll();
    }

    public function findByKey(string $roleKey): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM roles WHERE role_key = :key');
        $stmt->execute(['key' => $roleKey]);
        $row = $stmt->fetch();
        if (!$row) {
            return false;
        }
        $row['role_id'] = (int)$row['role_id'];
        return $row;
    }

    public function getPermissionsForUser(int $userId): array
    {
        $stmt = $this->db->prepare('
            SELECT u.role_id, u.is_admin, u.is_active,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE u.id = :id
        ');
        $stmt->execute(['id' => $userId]);
        $row = $stmt->fetch();
        if (!$row) {
            return [
                'role_id' => null,
                'role_key' => 'guest',
                'role_name' => 'Guest',
                'is_active' => false,
                'is_admin' => false,
                'permissions' => [],
            ];
        }

        if ($row['role_key'] === 'admin') {
            $perms = $this->db->query('SELECT permission_key FROM permissions ORDER BY permission_key ASC')
                ->fetchAll(PDO::FETCH_COLUMN);
        } elseif ($row['role_id'] !== null) {
            $pStmt = $this->db->prepare('
                SELECT p.permission_key
                FROM role_permissions rp
                INNER JOIN permissions p ON p.permission_id = rp.permission_id
                WHERE rp.role_id = :rid
                ORDER BY p.permission_key ASC
            ');
            $pStmt->execute(['rid' => (int)$row['role_id']]);
            $perms = $pStmt->fetchAll(PDO::FETCH_COLUMN);
        } else {
            $perms = [];
        }

        return [
            'role_id' => $row['role_id'] !== null ? (int)$row['role_id'] : null,
            'role_key' => $row['role_key'],
            'role_name' => $row['role_name'],
            'is_active' => (bool)($row['is_active'] ?? true),
            'is_admin' => $row['role_key'] === 'admin',
            'permissions' => array_values($perms),
        ];
    }

    public function getPermissionsByRoleKey(string $roleKey): array
    {
        if ($roleKey === 'admin') {
            return array_values(
                $this->db->query('SELECT permission_key FROM permissions ORDER BY permission_key ASC')
                    ->fetchAll(PDO::FETCH_COLUMN)
            );
        }
        $stmt = $this->db->prepare('
            SELECT p.permission_key
            FROM roles r
            INNER JOIN role_permissions rp ON rp.role_id = r.role_id
            INNER JOIN permissions p ON p.permission_id = rp.permission_id
            WHERE r.role_key = :key
            ORDER BY p.permission_key ASC
        ');
        $stmt->execute(['key' => $roleKey]);
        return array_values($stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    public function getRecentLogs(int $limit = 25): array
    {
        $stmt = $this->db->prepare('
            SELECT l.log_id, l.user_id, l.action, l.entity_type, l.entity_id,
                   l.metadata, l.ip_address, l.created_at,
                   u.full_name, u.email
            FROM activity_logs l
            LEFT JOIN users u ON u.id = l.user_id
            ORDER BY l.created_at DESC
            LIMIT :limit
        ');
        $stmt->bindValue('limit', max(1, min(100, $limit)), PDO::PARAM_INT);
        $stmt->execute();
        return array_map(fn($r) => [
            'log_id' => (int)$r['log_id'],
            'user_id' => $r['user_id'] !== null ? (int)$r['user_id'] : null,
            'actor_name' => $r['full_name'] ?? 'System',
            'actor_email' => $r['email'] ?? '',
            'action' => $r['action'],
            'entity_type' => $r['entity_type'] ?? '',
            'entity_id' => $r['entity_id'] ?? '',
            'metadata' => is_array($r['metadata']) ? $r['metadata'] : (json_decode((string)$r['metadata'], true) ?: []),
            'ip_address' => $r['ip_address'] ?? '',
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }
}
