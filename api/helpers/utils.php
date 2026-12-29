<?php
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

if (!function_exists('jsonResponse')) {
    function jsonResponse(bool $success, string $message, array $data = [], int $statusCode = 200): never
    {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($statusCode);
        $response = [
            'success' => $success,
            'message' => $message,
        ];
        if (!empty($data)) {
            $response = array_merge($response, $data);
        }
        echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

if (!function_exists('getRequestData')) {
    function getRequestData(): array
    {
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (str_contains(strtolower($contentType), 'application/json')) {
            $raw = file_get_contents('php://input');
            if ($raw !== false && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (is_array($decoded)) {
                    return $decoded;
                }
            }
            return [];
        }
        return $_POST;
    }
}

if (!function_exists('sanitizeText')) {
    function sanitizeText(?string $data): string
    {
        if ($data === null) {
            return '';
        }
        return trim($data);
    }
}

if (!function_exists('toPgBool')) {
    function toPgBool(mixed $value): string
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN) ? 'true' : 'false';
    }
}

if (!function_exists('resolveBrandLogoUrl')) {
    function resolveBrandLogoUrl(?string $logo): ?string
    {
        if (!$logo) {
            return null;
        }
        if (str_starts_with($logo, 'http://') || str_starts_with($logo, 'https://') || str_starts_with($logo, '/')) {
            return $logo;
        }
        if (str_starts_with($logo, 'uploads/')) {
            return '/api/' . $logo;
        }
        $uploadPath = dirname(__DIR__) . '/uploads/brands/' . $logo;
        if (file_exists($uploadPath)) {
            return '/api/uploads/brands/' . $logo;
        }
        return '/media/logo/' . $logo;
    }
}

if (!function_exists('resolveProductImageUrl')) {
    function resolveProductImageUrl(?string $imageUrl): ?string
    {
        if (!$imageUrl) {
            return null;
        }
        if (str_starts_with($imageUrl, 'http://') || str_starts_with($imageUrl, 'https://') || str_starts_with($imageUrl, '/')) {
            return $imageUrl;
        }
        if (str_starts_with($imageUrl, 'uploads/')) {
            return '/api/' . $imageUrl;
        }
        return '/api/uploads/products/' . ltrim($imageUrl, '/');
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

if (!function_exists('sendMockResetEmail')) {
    function sendMockResetEmail(string $email, string $resetLink): bool
    {
        $logDir = dirname(__DIR__) . '/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }
        $logFile = $logDir . '/mail.log';
        $timestamp = date('Y-m-d H:i:s');
        $emailContent = "==================================================\n"
            . "Timestamp: {$timestamp}\n"
            . "To: {$email}\n"
            . "Subject: Password Reset Request - The Mobile Store\n"
            . "--------------------------------------------------\n"
            . "Hello,\n\n"
            . "We received a request to reset your password. You can reset it by clicking the link below:\n"
            . "{$resetLink}\n\n"
            . "This link will expire in 1 hour.\n\n"
            . "If you did not make this request, please ignore this email.\n"
            . "==================================================\n\n";
        file_put_contents($logFile, $emailContent, FILE_APPEND);
        return true;
    }
}

if (!function_exists('checkRememberMe')) {
    function checkRememberMe(): void
    {
        if (session_status() === PHP_SESSION_NONE || isset($_SESSION['user_id'])) {
            return;
        }
        if (!empty($_COOKIE['remember_me'])) {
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
                        $expiryTimestamp = strtotime($tokenRow['expires']);
                        if ($expiryTimestamp > time() && hash_equals($tokenRow['hashed_validator'], hashToken($validator))) {
                            $userStmt = $db->prepare('SELECT id, email, full_name, is_admin FROM users WHERE id = :id');
                            $userStmt->execute(['id' => $tokenRow['user_id']]);
                            $user = $userStmt->fetch();
                            if ($user) {
                                $_SESSION['user_id'] = (int)$user['id'];
                                $_SESSION['email'] = $user['email'];
                                $_SESSION['full_name'] = $user['full_name'];
                                $_SESSION['is_admin'] = (bool)$user['is_admin'];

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
                        $delStmt = $db->prepare('DELETE FROM user_tokens WHERE id = :id');
                        $delStmt->execute(['id' => $tokenRow['id']]);
                    }
                } catch (PDOException $e) {
                    error_log('Remember Me error: ' . $e->getMessage());
                }
            }
            setcookie('remember_me', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
        }
    }
}

if (!function_exists('ensureSessionUserShape')) {
    function formatPublicUser(array $user): array
    {
        return [
            'id' => (int)$user['id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'phone_number' => $user['phone_number'] ?? null,
            'address' => $user['address'] ?? null,
            'is_admin' => (bool)$user['is_admin'],
            'created_at' => $user['created_at'] ?? null,
        ];
    }
}

if (!function_exists('removeUploadedFile')) {
    function removeUploadedFile(string $baseDir, ?string $relativePath): void
    {
        if (!$relativePath) {
            return;
        }
        $clean = ltrim(str_replace(['..', '\\'], ['', '/'], $relativePath), '/');
        $fullPath = $baseDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean);
        $realBase = realpath($baseDir);
        $realTarget = realpath($fullPath);
        if ($realBase && $realTarget && str_starts_with($realTarget, $realBase) && is_file($realTarget)) {
            @unlink($realTarget);
        }
    }
}
