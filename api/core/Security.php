<?php
declare(strict_types=1);

if (!function_exists('secureSessionStart')) {
    function secureSessionStart(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);
            require_once dirname(__DIR__) . '/config/database.php';
            $sessionName = envValue('SESSION_NAME', 'MOBILE_STORE_SESSID') ?: 'MOBILE_STORE_SESSID';
            session_set_cookie_params([
                'lifetime' => 0,
                'path' => '/',
                'domain' => '',
                'secure' => $isSecure,
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
            session_name($sessionName);
            session_start();
            checkRememberMe();
        }
    }
}

if (!function_exists('generateCSRFToken')) {
    function generateCSRFToken(): string
    {
        secureSessionStart();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }
}

if (!function_exists('validateCSRFToken')) {
    function validateCSRFToken(?string $token): bool
    {
        secureSessionStart();
        if (!isset($_SESSION['csrf_token']) || empty($token)) {
            return false;
        }
        return hash_equals($_SESSION['csrf_token'], $token);
    }
}

if (!function_exists('generateSecureToken')) {
    function generateSecureToken(int $bytes = 32): string
    {
        return bin2hex(random_bytes($bytes));
    }
}

if (!function_exists('hashToken')) {
    function hashToken(string $token): string
    {
        return hash('sha256', $token);
    }
}

if (!function_exists('checkRememberMe')) {
    function checkRememberMe(): void
    {
        if (session_status() === PHP_SESSION_NONE || isset($_SESSION['user_id'])) {
            return;
        }
        if (empty($_COOKIE['remember_me'])) {
            return;
        }
        $parts = explode(':', $_COOKIE['remember_me'], 2);
        if (count($parts) === 2) {
            [$selector, $validator] = $parts;
            require_once dirname(__DIR__) . '/config/database.php';
            try {
                $db = getDatabaseConnection();
                $stmt = $db->prepare('SELECT * FROM user_tokens WHERE selector = :selector');
                $stmt->execute(['selector' => $selector]);
                $tokenRow = $stmt->fetch();
                if ($tokenRow) {
                    $expiryTimestamp = strtotime((string)$tokenRow['expires']);
                    if ($expiryTimestamp > time() && hash_equals((string)$tokenRow['hashed_validator'], hashToken($validator))) {
                        $userStmt = $db->prepare('
                            SELECT u.id, u.email, u.full_name, u.is_admin, u.is_active,
                                   u.role_id,
                                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
                            FROM users u
                            LEFT JOIN roles r ON r.role_id = u.role_id
                            WHERE u.id = :id
                        ');
                        $userStmt->execute(['id' => $tokenRow['user_id']]);
                        $user = $userStmt->fetch();
                        if ($user && ($user['is_active'] ?? true)) {
                            require_once dirname(__DIR__) . '/models/RoleModel.php';
                            $perms = (new RoleModel())->getPermissionsByRoleKey((string)$user['role_key']);
                            $_SESSION['user_id'] = (int)$user['id'];
                            $_SESSION['email'] = $user['email'];
                            $_SESSION['full_name'] = $user['full_name'];
                            $_SESSION['role_id'] = $user['role_id'] !== null ? (int)$user['role_id'] : null;
                            $_SESSION['role_key'] = $user['role_key'];
                            $_SESSION['role_name'] = $user['role_name'];
                            $_SESSION['permissions'] = $perms;
                            $_SESSION['is_admin'] = $user['role_key'] === 'admin';

                            $newValidator = generateSecureToken(32);
                            $updateStmt = $db->prepare('UPDATE user_tokens SET hashed_validator = :h WHERE id = :id');
                            $updateStmt->execute([
                                'h' => hashToken($newValidator),
                                'id' => $tokenRow['id'],
                            ]);
                            $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                                || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);
                            setcookie('remember_me', $selector . ':' . $newValidator, [
                                'expires' => $expiryTimestamp,
                                'path' => '/',
                                'secure' => $isSecure,
                                'httponly' => true,
                                'samesite' => 'Lax',
                            ]);
                            return;
                        }
                    }
                    $db->prepare('DELETE FROM user_tokens WHERE id = :id')->execute(['id' => $tokenRow['id']]);
                }
            } catch (PDOException $e) {
                error_log('Remember Me error: ' . $e->getMessage());
            }
        }
        setcookie('remember_me', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
    }
}
