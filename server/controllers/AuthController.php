<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/utils.php';
class AuthController
{
    private $db;
    public function __construct()
    {
        $this->db = getDatabaseConnection();
    }
    public function register($fullName, $email, $password)
    {
        if (empty($fullName) || empty($email) || empty($password)) {
            return ['success' => false, 'message' => 'All fields are required.'];
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['success' => false, 'message' => 'Invalid email address format.'];
        }
        if (strlen($password) < 8) {
            return ['success' => false, 'message' => 'Password must be at least 8 characters long.'];
        }
        try {
            $stmt = $this->db->prepare("SELECT id FROM users WHERE email = :email");
            $stmt->execute(['email' => $email]);
            if ($stmt->fetch()) {
                return ['success' => false, 'message' => 'An account with this email address already exists.'];
            }
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            $insertStmt = $this->db->prepare("
                INSERT INTO users (full_name, email, password, is_admin)
                VALUES (:full_name, :email, :password, 0)
            ");
            $insertStmt->execute([
                'full_name' => $fullName,
                'email' => $email,
                'password' => $hashedPassword
            ]);
            $userId = (int) $this->db->lastInsertId();
            secureSessionStart();
            session_regenerate_id(true);
            $_SESSION['user_id'] = $userId;
            $_SESSION['email'] = $email;
            $_SESSION['full_name'] = $fullName;
            $_SESSION['is_admin'] = 0;
            return [
                'success' => true,
                'message' => 'Registration successful! Welcome to The Mobile Store.',
                'redirect' => '../../index.php'
            ];
        } catch (PDOException $e) {
            error_log("Registration DB Error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Registration failed due to a database error.'];
        }
    }
    public function login($email, $password, $rememberMe = false)
    {
        if (empty($email) || empty($password)) {
            return ['success' => false, 'message' => 'Email and Password are required.'];
        }
        try {
            $stmt = $this->db->prepare("SELECT * FROM users WHERE email = :email");
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();
            if (!$user || !password_verify($password, $user['password'])) {
                return ['success' => false, 'message' => 'Invalid email address or password.'];
            }
            secureSessionStart();
            session_regenerate_id(true);
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['email'] = $user['email'];
            $_SESSION['full_name'] = $user['full_name'];
            $_SESSION['is_admin'] = (int) $user['is_admin'];
            if ($rememberMe) {
                $selector = generateSecureToken(8);
                $validator = generateSecureToken(32);
                $hashedValidator = hashToken($validator);
                $expiresUnix = time() + 30 * 86400;
                $expires = date('Y-m-d H:i:s', $expiresUnix);
                $tokenStmt = $this->db->prepare("
                    INSERT INTO user_tokens (user_id, selector, hashed_validator, expires)
                    VALUES (:user_id, :selector, :hashed_validator, :expires)
                ");
                $tokenStmt->execute([
                    'user_id' => $user['id'],
                    'selector' => $selector,
                    'hashed_validator' => $hashedValidator,
                    'expires' => $expires
                ]);
                $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                    || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443);
                setcookie(
                    'remember_me',
                    $selector . ':' . $validator,
                    $expiresUnix,
                    '/',
                    '',
                    $isSecure,
                    true
                );
            }
            return [
                'success' => true,
                'message' => 'Login successful! Redirecting...',
                'redirect' => '../../index.php'
            ];
        } catch (PDOException $e) {
            error_log("Login DB Error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Authentication failed due to a database error.'];
        }
    }
    public function forgotPassword($email)
    {
        if (empty($email)) {
            return ['success' => false, 'message' => 'Email address is required.'];
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['success' => false, 'message' => 'Invalid email address format.'];
        }
        try {
            $stmt = $this->db->prepare("SELECT id FROM users WHERE email = :email");
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();
            $neutralMessage = 'If the email matches an account in our system, a password reset link has been sent.';
            if (!$user) {
                return ['success' => true, 'message' => $neutralMessage];
            }
            $userId = $user['id'];
            $cleanup = $this->db->prepare("DELETE FROM user_tokens WHERE user_id = :user_id");
            $cleanup->execute(['user_id' => $userId]);
            $selector = generateSecureToken(8);
            $validator = generateSecureToken(32);
            $hashedValidator = hashToken($validator);
            $expires = date('Y-m-d H:i:s', time() + 3600);
            $tokenStmt = $this->db->prepare("
                INSERT INTO user_tokens (user_id, selector, hashed_validator, expires)
                VALUES (:user_id, :selector, :hashed_validator, :expires)
            ");
            $tokenStmt->execute([
                'user_id' => $userId,
                'selector' => $selector,
                'hashed_validator' => $hashedValidator,
                'expires' => $expires
            ]);
            $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (isset($_SERVER['SERVER_PORT']) && $_SERVER['SERVER_PORT'] == 443) ? "https://" : "http://";
            $host = $_SERVER['HTTP_HOST'];
            $scriptDir = dirname($_SERVER['SCRIPT_NAME']);
            $projectRoot = rtrim(dirname(dirname(dirname($scriptDir))), '/\\');
            $resetLink = $protocol . $host . $projectRoot . "/client/views/user/reset-password.php?selector=" . $selector . "&validator=" . $validator;
            sendMockResetEmail($email, $resetLink);
            $responseData = [];
            if ($host === 'localhost' || $host === '127.0.0.1') {
                $responseData = ['debug_link' => $resetLink];
            }
            return [
                'success' => true,
                'message' => $neutralMessage,
                'data' => $responseData
            ];
        } catch (PDOException $e) {
            error_log("Forgot Password DB Error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Unable to process reset request.'];
        }
    }
    public function resetPassword($selector, $validator, $newPassword, $confirmPassword)
    {
        if (empty($selector) || empty($validator)) {
            return ['success' => false, 'message' => 'Invalid reset credentials.'];
        }
        if (empty($newPassword) || empty($confirmPassword)) {
            return ['success' => false, 'message' => 'Both password fields are required.'];
        }
        if ($newPassword !== $confirmPassword) {
            return ['success' => false, 'message' => 'Passwords do not match.'];
        }
        if (strlen($newPassword) < 8) {
            return ['success' => false, 'message' => 'Password must be at least 8 characters long.'];
        }
        try {
            $stmt = $this->db->prepare("SELECT * FROM user_tokens WHERE selector = :selector");
            $stmt->execute(['selector' => $selector]);
            $tokenRow = $stmt->fetch();
            if (!$tokenRow) {
                return ['success' => false, 'message' => 'This password reset link is invalid or has already been used.'];
            }
            $currentTimestamp = time();
            $expiryTimestamp = strtotime($tokenRow['expires']);
            if ($expiryTimestamp < $currentTimestamp) {
                $deleteStmt = $this->db->prepare("DELETE FROM user_tokens WHERE id = :id");
                $deleteStmt->execute(['id' => $tokenRow['id']]);
                return ['success' => false, 'message' => 'This reset link has expired. Please request a new one.'];
            }
            $hashedValidator = hashToken($validator);
            if (!hash_equals($tokenRow['hashed_validator'], $hashedValidator)) {
                return ['success' => false, 'message' => 'Corrupt reset link. Security verification failed.'];
            }
            $userId = $tokenRow['user_id'];
            $newHashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
            $this->db->beginTransaction();
            $updateStmt = $this->db->prepare("UPDATE users SET password = :password WHERE id = :id");
            $updateStmt->execute([
                'password' => $newHashedPassword,
                'id' => $userId
            ]);
            $deleteStmt = $this->db->prepare("DELETE FROM user_tokens WHERE user_id = :user_id");
            $deleteStmt->execute(['user_id' => $userId]);
            $this->db->commit();
            return ['success' => true, 'message' => 'Password successfully reset! You can now log in with your new password.'];
        } catch (PDOException $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log("Reset Password DB Error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Reset password failed due to a database error.'];
        }
    }
}
