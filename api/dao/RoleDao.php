<?php
declare(strict_types=1);

class RoleDao extends BaseDao
{
    public function getAllRoles(): array
    {
        $roles = $this->db->query('
            SELECT r.role_id, r.role_key, r.role_name, r.description, r.is_system,
                   (SELECT COUNT(*) FROM users u WHERE u.role_id = r.role_id) AS user_count
            FROM roles r
            ORDER BY r.role_id ASC
        ')->fetchAll();

        $permRows = $this->db->query('
            SELECT rp.role_id, p.permission_key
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
}
