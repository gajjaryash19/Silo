<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/core/bootstrap.php';
require_once dirname(__DIR__) . '/models/RoleModel.php';

class AuthController
{
    private PDO $db;
    private RoleModel $roleModel;

    public function __construct()
    {
        $this->db = getDatabaseConnection();
        $this->roleModel = new RoleModel();
    }

    private function applySessionRole(array $user): array
    {
        $roleKey = $user['role_key'] ?? (!empty($user['is_admin']) ? 'admin' : 'customer');
        $roleName = $user['role_name'] ?? match ($roleKey) {
            'admin' => 'Admin',
            'product_manager' => 'Product Manager',
            'order_support_staff' => 'Order & Support Staff',
            default => 'Customer',
        };
        $permissions = $this->roleModel->getPermissionsByRoleKey((string)$roleKey);

        $_SESSION['user_id'] = (int)$user['id'];
        $_SESSION['email'] = $user['email'];
        $_SESSION['full_name'] = $user['full_name'];
        $_SESSION['role_id'] = isset($user['role_id']) && $user['role_id'] !== null ? (int)$user['role_id'] : null;
        $_SESSION['role_key'] = $roleKey;
        $_SESSION['role_name'] = $roleName;
        $_SESSION['permissions'] = $permissions;
        $_SESSION['is_admin'] = $roleKey === 'admin';

        $user['role_key'] = $roleKey;
        $user['role_name'] = $roleName;
        $user['permissions'] = $permissions;
        return $user;
    }

    public function me(): array
    {
        secureSessionStart();
        $csrf = generateCSRFToken();
        if (!isset($_SESSION['user_id'])) {
            return [
                'authenticated' => false,
                'user' => null,
                'csrf_token' => $csrf,
                'cart_count' => 0,
            ];
        }

        $stmt = $this->db->prepare('
            SELECT u.id, u.full_name, u.email, u.phone_number, u.address,
                   u.role_id, u.is_admin, u.is_active,
                   u.email_verified, u.email_verified_at, u.phone_verified, u.phone_verified_at,
                   u.created_at,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE u.id = :id
        ');
        $stmt->execute(['id' => (int)$_SESSION['user_id']]);
        $user = $stmt->fetch();

        if (!$user || !($user['is_active'] ?? true)) {
            $_SESSION = [];
            return [
                'authenticated' => false,
                'user' => null,
                'csrf_token' => $csrf,
                'cart_count' => 0,
            ];
        }

        $cartStmt = $this->db->prepare('SELECT COALESCE(SUM(quantity), 0) FROM cart WHERE user_id = :user_id');
        $cartStmt->execute(['user_id' => (int)$user['id']]);
        $cartCount = (int)$cartStmt->fetchColumn();

        $user = $this->applySessionRole($user);

        return [
            'authenticated' => true,
            'user' => formatPublicUser($user),
            'csrf_token' => $csrf,
            'cart_count' => $cartCount,
        ];
    }

    public function register(string $fullName, string $email, string $password, string $phone = ''): array
    {
        $fullName = sanitizeText($fullName);
        $email = strtolower(sanitizeText($email));
        $phone = sanitizeText($phone);

        if ($fullName === '' || $email === '' || $password === '') {
            return ['success' => false, 'message' => 'All fields are required.'];
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['success' => false, 'message' => 'Invalid email address format.'];
        }
        if (strlen($password) < 8) {
            return ['success' => false, 'message' => 'Password must be at least 8 characters long.'];
        }

        try {
            $check = $this->db->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(:email)');
            $check->execute(['email' => $email]);
            if ($check->fetch()) {
                return ['success' => false, 'message' => 'An account with this email address already exists.'];
            }

            $customerRole = $this->roleModel->findByKey('customer');
            $customerRoleId = $customerRole ? (int)$customerRole['role_id'] : null;

            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $this->db->prepare('
                INSERT INTO users (full_name, email, password, phone_number, role_id, is_admin, is_active)
                VALUES (:full_name, :email, :password, NULLIF(:phone, \'\'), :role_id, FALSE, TRUE)
                RETURNING id, full_name, email, phone_number, address, role_id, is_admin, is_active,
                          email_verified, email_verified_at, phone_verified, phone_verified_at, created_at
            ');
            $stmt->execute([
                'full_name' => $fullName,
                'email' => $email,
                'password' => $hash,
                'phone' => $phone,
                'role_id' => $customerRoleId,
            ]);
            $user = $stmt->fetch();
            $user['role_key'] = 'customer';
            $user['role_name'] = 'Customer';

            secureSessionStart();
            session_regenerate_id(true);
            $user = $this->applySessionRole($user);

            return [
                'success' => true,
                'message' => 'Registration successful! Welcome to Silo.',
                'user' => formatPublicUser($user),
                'csrf_token' => generateCSRFToken(),
            ];
        } catch (PDOException $e) {
            error_log('Register error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Registration failed due to a database error.'];
        }
    }

    public function login(string $email, string $password, bool $rememberMe = false): array
    {
        $email = strtolower(sanitizeText($email));
        if ($email === '' || $password === '') {
            return ['success' => false, 'message' => 'Email and password are required.'];
        }

        try {
            $stmt = $this->db->prepare('
                SELECT u.*,
                       COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                       COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
                FROM users u
                LEFT JOIN roles r ON r.role_id = u.role_id
                WHERE LOWER(u.email) = LOWER(:email)
            ');
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();

            if (!$user || !password_verify($password, $user['password'])) {
                return ['success' => false, 'message' => 'Invalid email address or password.'];
            }
            if (!($user['is_active'] ?? true)) {
                return ['success' => false, 'message' => 'This account has been deactivated. Please contact support.'];
            }

            secureSessionStart();
            session_regenerate_id(true);
            $user = $this->applySessionRole($user);

            if ($rememberMe) {
                $selector = generateSecureToken(8);
                $validator = generateSecureToken(32);
                $expiresUnix = time() + 30 * 86400;
                $expires = gmdate('Y-m-d H:i:s+00', $expiresUnix);

                $tok = $this->db->prepare('
                    INSERT INTO user_tokens (user_id, selector, hashed_validator, expires)
                    VALUES (:user_id, :selector, :hashed_validator, :expires)
                ');
                $tok->execute([
                    'user_id' => (int)$user['id'],
                    'selector' => $selector,
                    'hashed_validator' => hashToken($validator),
                    'expires' => $expires,
                ]);

                $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                    || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);
                setcookie('remember_me', $selector . ':' . $validator, [
                    'expires' => $expiresUnix,
                    'path' => '/',
                    'secure' => $isSecure,
                    'httponly' => true,
                    'samesite' => 'Lax',
                ]);
            }

            $cartStmt = $this->db->prepare('SELECT COALESCE(SUM(quantity), 0) FROM cart WHERE user_id = :user_id');
            $cartStmt->execute(['user_id' => (int)$user['id']]);

            return [
                'success' => true,
                'message' => 'Login successful!',
                'user' => formatPublicUser($user),
                'csrf_token' => generateCSRFToken(),
                'cart_count' => (int)$cartStmt->fetchColumn(),
            ];
        } catch (PDOException $e) {
            error_log('Login error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Authentication failed due to a database error.'];
        }
    }

    public function forgotPassword(string $email): array
    {
        $email = strtolower(sanitizeText($email));
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['success' => false, 'message' => 'Please enter a valid email address.'];
        }

        try {
            $stmt = $this->db->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(:email)');
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();

            $neutralMessage = 'If the email matches an account in our system, a password reset link has been sent.';
            if (!$user) {
                return ['success' => true, 'message' => $neutralMessage];
            }

            $userId = (int)$user['id'];
            $this->db->prepare('DELETE FROM user_tokens WHERE user_id = :uid')->execute(['uid' => $userId]);

            $selector = generateSecureToken(8);
            $validator = generateSecureToken(32);
            $expires = gmdate('Y-m-d H:i:s+00', time() + 3600);

            $this->db->prepare('
                INSERT INTO user_tokens (user_id, selector, hashed_validator, expires)
                VALUES (:uid, :selector, :hashed, :expires)
            ')->execute([
                'uid' => $userId,
                'selector' => $selector,
                'hashed' => hashToken($validator),
                'expires' => $expires,
            ]);

            $appBase = rtrim(envValue('APP_BASE_URL', 'http://localhost:5173') ?: 'http://localhost:5173', '/');
            $resetLink = "{$appBase}/reset-password?selector={$selector}&validator={$validator}";
            sendMockResetEmail($email, $resetLink);

            $host = $_SERVER['HTTP_HOST'] ?? '';
            $isLocal = str_contains($host, 'localhost') || str_contains($host, '127.0.0.1');

            return [
                'success' => true,
                'message' => $neutralMessage,
                'debug_link' => $isLocal ? $resetLink : null,
            ];
        } catch (PDOException $e) {
            error_log('Forgot password error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Unable to process reset request.'];
        }
    }

    public function resetPassword(string $selector, string $validator, string $newPassword, string $confirmPassword): array
    {
        if ($selector === '' || $validator === '') {
            return ['success' => false, 'message' => 'Invalid reset credentials.'];
        }
        if ($newPassword === '' || $confirmPassword === '') {
            return ['success' => false, 'message' => 'Both password fields are required.'];
        }
        if ($newPassword !== $confirmPassword) {
            return ['success' => false, 'message' => 'Passwords do not match.'];
        }
        if (strlen($newPassword) < 8) {
            return ['success' => false, 'message' => 'Password must be at least 8 characters long.'];
        }

        try {
            $stmt = $this->db->prepare('SELECT * FROM user_tokens WHERE selector = :selector');
            $stmt->execute(['selector' => $selector]);
            $tokenRow = $stmt->fetch();

            if (!$tokenRow) {
                return ['success' => false, 'message' => 'This password reset link is invalid or has already been used.'];
            }
            if (strtotime($tokenRow['expires']) < time()) {
                $this->db->prepare('DELETE FROM user_tokens WHERE id = :id')->execute(['id' => $tokenRow['id']]);
                return ['success' => false, 'message' => 'This reset link has expired. Please request a new one.'];
            }
            if (!hash_equals($tokenRow['hashed_validator'], hashToken($validator))) {
                return ['success' => false, 'message' => 'Security verification failed for this reset link.'];
            }

            $userId = (int)$tokenRow['user_id'];
            $this->db->beginTransaction();
            $this->db->prepare('UPDATE users SET password = :pw WHERE id = :id')->execute([
                'pw' => password_hash($newPassword, PASSWORD_DEFAULT),
                'id' => $userId,
            ]);
            $this->db->prepare('DELETE FROM user_tokens WHERE user_id = :uid')->execute(['uid' => $userId]);
            $this->db->commit();

            return ['success' => true, 'message' => 'Password successfully reset! You can now sign in.'];
        } catch (PDOException $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log('Reset password error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Reset password failed due to a database error.'];
        }
    }
}
