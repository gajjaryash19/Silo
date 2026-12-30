<?php
declare(strict_types=1);

if (!function_exists('isHttpsRequest')) {
    function isHttpsRequest(): bool
    {
        $forwardedProto = strtolower(trim(explode(',', (string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''))[0]));
        return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || $forwardedProto === 'https'
            || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);
    }
}

if (!function_exists('secureSessionStart')) {
    function secureSessionStart(): void
    {
        if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
            $sessionName = envValue('SESSION_NAME', 'MOBILE_STORE_SESSID') ?: 'MOBILE_STORE_SESSID';
            session_set_cookie_params([
                'lifetime' => 0,
                'path' => '/',
                'domain' => '',
                'secure' => isHttpsRequest(),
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
        if (session_status() === PHP_SESSION_NONE || isset($_SESSION['user_id']) || empty($_COOKIE['remember_me'])) {
            return;
        }

        $parts = explode(':', (string)$_COOKIE['remember_me'], 2);
        if (count($parts) === 2) {
            [$selector, $validator] = $parts;
            try {
                $userDao = new UserDao();
                $tokenRow = $userDao->findRememberToken($selector);
                if ($tokenRow) {
                    $expiryTimestamp = strtotime((string)$tokenRow['expires']);
                    if ($expiryTimestamp > time() && hash_equals((string)$tokenRow['hashed_validator'], hashToken($validator))) {
                        $user = $userDao->findForSession((int)$tokenRow['user_id']);
                        if ($user && ($user['is_active'] ?? true)) {
                            $perms = (new RoleDao())->getPermissionsByRoleKey((string)$user['role_key']);
                            $_SESSION['user_id'] = (int)$user['id'];
                            $_SESSION['email'] = $user['email'];
                            $_SESSION['full_name'] = $user['full_name'];
                            $_SESSION['role_id'] = $user['role_id'] !== null ? (int)$user['role_id'] : null;
                            $_SESSION['role_key'] = $user['role_key'];
                            $_SESSION['role_name'] = $user['role_name'];
                            $_SESSION['permissions'] = $perms;
                            $_SESSION['is_admin'] = $user['role_key'] === 'admin';

                            $newValidator = generateSecureToken(32);
                            $userDao->rotateRememberToken((int)$tokenRow['id'], hashToken($newValidator));
                            setcookie('remember_me', $selector . ':' . $newValidator, [
                                'expires' => $expiryTimestamp,
                                'path' => '/',
                                'secure' => isHttpsRequest(),
                                'httponly' => true,
                                'samesite' => 'Lax',
                            ]);
                            return;
                        }
                    }
                    $userDao->deleteTokenById((int)$tokenRow['id']);
                }
            } catch (Throwable $e) {
                ErrorHandler::log($e);
            }
        }
        setcookie('remember_me', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
    }
}
