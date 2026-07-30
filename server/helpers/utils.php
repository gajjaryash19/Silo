<?php

if (!function_exists('secureSessionStart')) {
    function secureSessionStart()
    {
        if (session_status() === PHP_SESSION_NONE) {
            
            $cookieParams = session_get_cookie_params();

            $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);

            session_set_cookie_params([
                'lifetime' => 0, 
                'path' => '/',
                'domain' => '',
                'secure' => $isSecure,
                'httponly' => true,
                'samesite' => 'Lax' 
            ]);

            session_name('MOBILE_STORE_SESSID');

            session_start();

            checkRememberMe();
        }
    }
}

if (!function_exists('generateCSRFToken')) {
    function generateCSRFToken()
    {
        secureSessionStart();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }
}

if (!function_exists('validateCSRFToken')) {
    function validateCSRFToken($token)
    {
        secureSessionStart();
        if (!isset($_SESSION['csrf_token']) || empty($token)) {
            return false;
        }
        return hash_equals($_SESSION['csrf_token'], $token);
    }
}

if (!function_exists('jsonResponse')) {
    function jsonResponse($success, $message, $data = [], $statusCode = 200)
    {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($statusCode);

        $response = [
            'success' => (bool) $success,
            'message' => $message
        ];

        if (!empty($data)) {
            $response = array_merge($response, $data);
        }

        echo json_encode($response);
        exit;
    }
}

if (!function_exists('sanitizeInput')) {
    function sanitizeInput($data)
    {
        if ($data === null)
            return '';
        return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
    }
}

if (!function_exists('generateSecureToken')) {
    function generateSecureToken($bytes = 32)
    {
        return bin2hex(random_bytes($bytes));
    }
}

if (!function_exists('hashToken')) {
    function hashToken($token)
    {
        return hash('sha256', $token);
    }
}

if (!function_exists('sendMockResetEmail')) {
    function sendMockResetEmail($email, $resetLink)
    {
        $logDir = dirname(__DIR__) . '/logs';
        if (!file_exists($logDir)) {
            mkdir($logDir, 0777, true);
        }

        $logFile = $logDir . '/mail.log';
        $timestamp = date('Y-m-d H:i:s');

        $emailContent = "==================================================\n";
        $emailContent .= "Timestamp: $timestamp\n";
        $emailContent .= "To: $email\n";
        $emailContent .= "Subject: Password Reset Request - The Mobile Store\n";
        $emailContent .= "--------------------------------------------------\n";
        $emailContent .= "Hello,\n\n";
        $emailContent .= "We received a request to reset your password. You can reset it by clicking the link below:\n";
        $emailContent .= "$resetLink\n\n";
        $emailContent .= "This link will expire in 1 hour.\n\n";
        $emailContent .= "If you did not make this request, please ignore this email.\n";
        $emailContent .= "==================================================\n\n";

        file_put_contents($logFile, $emailContent, FILE_APPEND);
        return true;
    }
}

if (!function_exists('checkRememberMe')) {
    function checkRememberMe()
    {
        
        if (session_status() === PHP_SESSION_NONE || isset($_SESSION['user_id'])) {
            return;
        }

        if (!empty($_COOKIE['remember_me'])) {
            $cookieValue = $_COOKIE['remember_me'];
            $parts = explode(':', $cookieValue, 2);

            if (count($parts) === 2) {
                $selector = $parts[0];
                $validator = $parts[1];

                require_once dirname(__DIR__) . '/config/database.php';
                $db = getDatabaseConnection();

                try {
                    
                    $stmt = $db->prepare("SELECT * FROM user_tokens WHERE selector = :selector");
                    $stmt->execute(['selector' => $selector]);
                    $tokenRow = $stmt->fetch();

                    if ($tokenRow) {
                        $currentTimestamp = time();
                        $expiryTimestamp = strtotime($tokenRow['expires']);

                        if ($expiryTimestamp > $currentTimestamp) {
                            $hashedValidator = hashToken($validator);

                            if (hash_equals($tokenRow['hashed_validator'], $hashedValidator)) {
                                
                                $userStmt = $db->prepare("SELECT * FROM users WHERE id = :id");
                                $userStmt->execute(['id' => $tokenRow['user_id']]);
                                $user = $userStmt->fetch();

                                if ($user) {
                                    
                                    $_SESSION['user_id'] = $user['id'];
                                    $_SESSION['email'] = $user['email'];
                                    $_SESSION['full_name'] = $user['full_name'];
                                    $_SESSION['is_admin'] = (int)$user['is_admin'];

                                    $newValidator = generateSecureToken(32);
                                    $newHashedValidator = hashToken($newValidator);

                                    $updateStmt = $db->prepare("
                                        UPDATE user_tokens 
                                        SET hashed_validator = :hashed_validator 
                                        WHERE id = :id
                                    ");
                                    $updateStmt->execute([
                                        'hashed_validator' => $newHashedValidator,
                                        'id' => $tokenRow['id']
                                    ]);

                                    $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                                        || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);

                                    setcookie(
                                        'remember_me',
                                        $selector . ':' . $newValidator,
                                        $expiryTimestamp, 
                                        '/',
                                        '',
                                        $isSecure,
                                        true 
                                    );
                                    return;
                                }
                            }
                        }

                        $deleteStmt = $db->prepare("DELETE FROM user_tokens WHERE id = :id");
                        $deleteStmt->execute(['id' => $tokenRow['id']]);
                    }
                } catch (PDOException $e) {
                    error_log("Remember Me verification database error: " . $e->getMessage());
                }
            }

            setcookie('remember_me', '', time() - 3600, '/');
        }
    }
}

if (!function_exists('ensureReturnRequestsTableExists')) {
    function ensureReturnRequestsTableExists($db)
    {
        try {
            $sql = "CREATE TABLE IF NOT EXISTS `return_requests` (
                `return_id` int(11) NOT NULL AUTO_INCREMENT,
                `order_id` int(11) NOT NULL,
                `user_id` int(11) NOT NULL,
                `order_item_id` int(11) DEFAULT NULL,
                `reason` varchar(255) NOT NULL,
                `comments` text DEFAULT NULL,
                `status` varchar(50) NOT NULL DEFAULT 'Requested',
                `admin_notes` text DEFAULT NULL,
                `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
                `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                PRIMARY KEY (`return_id`),
                KEY `order_id` (`order_id`),
                KEY `user_id` (`user_id`),
                KEY `order_item_id` (`order_item_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
            $db->exec($sql);
        } catch (\PDOException $e) {
            error_log("Failed to ensure return_requests table: " . $e->getMessage());
        }
    }
}

if (!function_exists('getSpecIcon')) {
    function getSpecIcon($key) {
        $map = [
            'display' => 'smartphone',
            'screen' => 'smartphone',
            'screen_size' => 'smartphone',
            'processor' => 'memory',
            'cpu' => 'memory',
            'chipset' => 'memory',
            'ram' => 'ram',
            'memory' => 'ram',
            'storage' => 'hard_drive',
            'rom' => 'hard_drive',
            'internal' => 'hard_drive',
            'battery' => 'battery_charging_full',
            'charging' => 'bolt',
            'camera' => 'photo_camera',
            'main_camera' => 'photo_camera',
            'front_camera' => 'photo_camera',
            'os' => 'android',
            'operating_system' => 'android',
            'network' => '5g',
            'connectivity' => 'wifi',
            'weight' => 'weight',
            'dimensions' => 'aspect_ratio'
        ];
        $normalized = strtolower(trim(str_replace([' ', '-'], '_', $key)));
        return $map[$normalized] ?? 'info';
    }
}

if (!function_exists('getStatusBadgeClass')) {
    function getStatusBadgeClass($status) {
        $st = strtolower(trim((string)$status));
        if (in_array($st, ['delivered', 'approved', 'accepted', 'completed'])) {
            return 'badge-success';
        } elseif (in_array($st, ['pending', 'requested'])) {
            return 'badge-warning';
        } elseif (in_array($st, ['declined', 'cancelled', 'rejected'])) {
            return 'badge-error';
        }
        return 'badge-info';
    }
}