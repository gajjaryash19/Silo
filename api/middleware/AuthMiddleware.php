<?php
require_once dirname(__DIR__) . '/core/bootstrap.php';
require_once dirname(__DIR__) . '/models/RoleModel.php';

class AuthMiddleware
{
    public static function checkCSRF(): void
    {
        secureSessionStart();
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? $_POST['csrf_token'] ?? null;
        if ($token === null) {
            $body = getRequestData();
            $token = $body['csrf_token'] ?? null;
        }
        if ($token === null || !validateCSRFToken((string)$token)) {
            jsonResponse(false, 'Invalid or missing CSRF token. Request blocked.', [], 403);
        }
    }

    public static function requireAuth(): int
    {
        secureSessionStart();
        if (!isset($_SESSION['user_id'])) {
            jsonResponse(false, 'Authentication required. Please sign in.', ['login_required' => true], 401);
        }
        return (int)$_SESSION['user_id'];
    }

    public static function hydrateRole(int $userId): array
    {
        $info = (new RoleModel())->getPermissionsForUser($userId);
        if (!$info['is_active']) {
            $_SESSION = [];
            jsonResponse(false, 'Your account has been deactivated. Contact an administrator.', ['login_required' => true], 403);
        }
        $_SESSION['role_id'] = $info['role_id'];
        $_SESSION['role_key'] = $info['role_key'];
        $_SESSION['role_name'] = $info['role_name'];
        $_SESSION['is_admin'] = $info['is_admin'];
        $_SESSION['permissions'] = $info['permissions'];
        return $info;
    }

    public static function hasPermission(string $permission): bool
    {
        secureSessionStart();
        if (!isset($_SESSION['user_id'])) {
            return false;
        }
        $info = self::hydrateRole((int)$_SESSION['user_id']);
        return $info['is_admin'] || in_array($permission, $info['permissions'], true);
    }

    public static function requireStaff(): int
    {
        $userId = self::requireAuth();
        $info = self::hydrateRole($userId);
        if (!$info['is_admin'] && !in_array('admin.access', $info['permissions'], true)) {
            jsonResponse(false, 'Forbidden. Staff or administrator access required.', [], 403);
        }
        return $userId;
    }

    public static function requirePermission(string $permission): int
    {
        $userId = self::requireAuth();
        $info = self::hydrateRole($userId);
        if (!$info['is_admin'] && !in_array($permission, $info['permissions'], true)) {
            jsonResponse(false, "Forbidden. Missing required permission: {$permission}.", [], 403);
        }
        return $userId;
    }

    public static function requireAdmin(): int
    {
        $userId = self::requireAuth();
        $info = self::hydrateRole($userId);
        if (!$info['is_admin']) {
            jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
        }
        return $userId;
    }

    public static function requireMethod(string|array $allowed): void
    {
        $methods = is_array($allowed) ? $allowed : [$allowed];
        if (!in_array($_SERVER['REQUEST_METHOD'], $methods, true)) {
            jsonResponse(false, 'Method Not Allowed.', [], 405);
        }
    }
}
