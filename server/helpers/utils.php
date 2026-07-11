<?php
// Secure Session Helper
if (!function_exists('secureSessionStart')) {
    function secureSessionStart()
    {
        if (session_status() === PHP_SESSION_NONE) {
            // Configure secure session cookie params
            $cookieParams = session_get_cookie_params();

            // Check if HTTPS is active
            $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);

            session_set_cookie_params([
                'lifetime' => 0, // Session cookie
                'path' => '/',
                'domain' => '',
                'secure' => $isSecure,
                'httponly' => true,
                'samesite' => 'Lax' // Allow navigation to site from external with active session
            ]);

            // Set custom session name for added security
            session_name('MOBILE_STORE_SESSID');

            session_start();

            // Run remember me check if not already authenticated
            checkRememberMe();
        }
    }
}

// Generate CSRF Token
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

// Validate CSRF Token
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

// Standardized JSON Response helper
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

// Input Sanitization
if (!function_exists('sanitizeInput')) {
    function sanitizeInput($data)
    {
        if ($data === null)
            return '';
        return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
    }
}

// Generate secure random token
if (!function_exists('generateSecureToken')) {
    function generateSecureToken($bytes = 32)
    {
        return bin2hex(random_bytes($bytes));
    }
}

// Hash token safely
if (!function_exists('hashToken')) {
    function hashToken($token)
    {
        return hash('sha256', $token);
    }
}

// Mock Email Utility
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

        // Append to the mail log file
        file_put_contents($logFile, $emailContent, FILE_APPEND);
        return true;
    }
}

if (!function_exists('checkRememberMe')) {
    function checkRememberMe()
    {
        // Skip check if user is already logged in or session is not active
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
                    // Check if token exists in DB
                    $stmt = $db->prepare("SELECT * FROM user_tokens WHERE selector = :selector");
                    $stmt->execute(['selector' => $selector]);
                    $tokenRow = $stmt->fetch();

                    if ($tokenRow) {
                        $currentTimestamp = time();
                        $expiryTimestamp = strtotime($tokenRow['expires']);

                        // If not expired, verify hashed validator
                        if ($expiryTimestamp > $currentTimestamp) {
                            $hashedValidator = hashToken($validator);

                            if (hash_equals($tokenRow['hashed_validator'], $hashedValidator)) {
                                // Find user matching token user_id
                                $userStmt = $db->prepare("SELECT * FROM users WHERE id = :id");
                                $userStmt->execute(['id' => $tokenRow['user_id']]);
                                $user = $userStmt->fetch();

                                if ($user) {
                                    // Log user in
                                    $_SESSION['user_id'] = $user['id'];
                                    $_SESSION['email'] = $user['email'];
                                    $_SESSION['full_name'] = $user['full_name'];
                                    $_SESSION['is_admin'] = (int)$user['is_admin'];

                                    // Rotate validator token for security (prevent replay attacks)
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

                                    // Re-send remember_me cookie with same selector and new validator
                                    $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                                        || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);

                                    setcookie(
                                        'remember_me',
                                        $selector . ':' . $newValidator,
                                        $expiryTimestamp, // Retain original expiry
                                        '/',
                                        '',
                                        $isSecure,
                                        true // HttpOnly
                                    );
                                    return;
                                }
                            }
                        }

                        // Expired or invalid validator -> cleanup database
                        $deleteStmt = $db->prepare("DELETE FROM user_tokens WHERE id = :id");
                        $deleteStmt->execute(['id' => $tokenRow['id']]);
                    }
                } catch (PDOException $e) {
                    error_log("Remember Me verification database error: " . $e->getMessage());
                }
            }

            // Remove cookie if invalid/expired
            setcookie('remember_me', '', time() - 3600, '/');
        }
    }
}