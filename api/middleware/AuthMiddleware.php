<?php
require_once dirname(__DIR__) . '/helpers/utils.php';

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

    public static function requireAdmin(): int
    {
        $userId = self::requireAuth();
        if (empty($_SESSION['is_admin'])) {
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
