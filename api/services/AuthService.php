<?php
declare(strict_types=1);

class AuthService
{
    private UserDao $users;
    private RoleDao $roles;
    private CartDao $carts;
    private ActivityLogDao $logs;

    public function __construct()
    {
        $this->users = new UserDao();
        $this->roles = new RoleDao();
        $this->carts = new CartDao();
        $this->logs = new ActivityLogDao();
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
        $permissions = $this->roles->getPermissionsByRoleKey((string)$roleKey);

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

        $user = $this->users->findForSession((int)$_SESSION['user_id']);
        if (!$user || !($user['is_active'] ?? true)) {
            $_SESSION = [];
            return [
                'authenticated' => false,
                'user' => null,
                'csrf_token' => $csrf,
                'cart_count' => 0,
            ];
        }

        $user = $this->applySessionRole($user);
        return [
            'authenticated' => true,
            'user' => formatPublicUser($user),
            'csrf_token' => $csrf,
            'cart_count' => $this->carts->countItems((int)$user['id']),
        ];
    }

    public function register(string $fullName, string $email, string $password, string $phone = ''): array
    {
        $fullName = sanitizeText($fullName);
        $email = strtolower(sanitizeText($email));
        $phone = sanitizeText($phone);

        if ($fullName === '' || $email === '' || $password === '') {
            throw new BadRequestException('All fields are required.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequestException('Invalid email address format.');
        }
        if (strlen($password) < 8) {
            throw new BadRequestException('Password must be at least 8 characters long.');
        }
        if ($this->users->findIdByEmail($email) !== null) {
            throw new BadRequestException('An account with this email address already exists.');
        }

        $customerRole = $this->roles->findByKey('customer');
        $customerRoleId = $customerRole ? (int)$customerRole['role_id'] : null;
        $user = $this->users->createCustomer($fullName, $email, password_hash($password, PASSWORD_DEFAULT), $phone, $customerRoleId);
        $user['role_key'] = 'customer';
        $user['role_name'] = 'Customer';

        secureSessionStart();
        session_regenerate_id(true);
        $user = $this->applySessionRole($user);

        return [
            'user' => formatPublicUser($user),
            'csrf_token' => generateCSRFToken(),
        ];
    }

    public function login(string $email, string $password, bool $rememberMe = false): array
    {
        $email = strtolower(sanitizeText($email));
        if ($email === '' || $password === '') {
            throw new UnauthorizedException('Email and password are required.', []);
        }

        $user = $this->users->findByEmail($email);
        if (!$user || !password_verify($password, $user['password'])) {
            throw new UnauthorizedException('Invalid email address or password.', []);
        }
        if (!($user['is_active'] ?? true)) {
            throw new UnauthorizedException('This account has been deactivated. Please contact support.', []);
        }

        secureSessionStart();
        session_regenerate_id(true);
        $user = $this->applySessionRole($user);

        if ($rememberMe) {
            $selector = generateSecureToken(8);
            $validator = generateSecureToken(32);
            $expiresUnix = time() + 30 * 86400;
            $this->users->createUserToken((int)$user['id'], $selector, hashToken($validator), gmdate('Y-m-d H:i:s+00', $expiresUnix));
            setcookie('remember_me', $selector . ':' . $validator, [
                'expires' => $expiresUnix,
                'path' => '/',
                'secure' => isHttpsRequest(),
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
        }

        return [
            'user' => formatPublicUser($user),
            'csrf_token' => generateCSRFToken(),
            'cart_count' => $this->carts->countItems((int)$user['id']),
        ];
    }

    public function logout(): void
    {
        secureSessionStart();
        if (!empty($_COOKIE['remember_me'])) {
            $parts = explode(':', (string)$_COOKIE['remember_me'], 2);
            if (count($parts) === 2) {
                try {
                    $this->users->deleteTokenBySelector($parts[0]);
                } catch (Throwable $e) {
                    ErrorHandler::log($e);
                }
            }
            setcookie('remember_me', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
        }

        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => 'Lax',
            ]);
        }
        session_destroy();
    }

    public function forgotPassword(string $email): array
    {
        $email = strtolower(sanitizeText($email));
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequestException('Please enter a valid email address.');
        }

        $neutralMessage = 'If the email matches an account in our system, a password reset link has been sent.';
        $userId = $this->users->findIdByEmail($email);
        if ($userId === null) {
            return ['message' => $neutralMessage, 'data' => []];
        }

        $this->users->deleteTokensForUser($userId);
        $selector = generateSecureToken(8);
        $validator = generateSecureToken(32);
        $this->users->createUserToken($userId, $selector, hashToken($validator), gmdate('Y-m-d H:i:s+00', time() + 3600));

        $appBase = rtrim(envValue('APP_BASE_URL', 'http://localhost:5173') ?: 'http://localhost:5173', '/');
        $resetLink = "{$appBase}/reset-password?selector={$selector}&validator={$validator}";
        sendMockResetEmail($email, $resetLink);

        $host = $_SERVER['HTTP_HOST'] ?? '';
        $isLocal = str_contains($host, 'localhost') || str_contains($host, '127.0.0.1');

        return [
            'message' => $neutralMessage,
            'data' => ['debug_link' => $isLocal ? $resetLink : null],
        ];
    }

    public function resetPassword(string $selector, string $validator, string $newPassword, string $confirmPassword): void
    {
        if ($selector === '' || $validator === '') {
            throw new BadRequestException('Invalid reset credentials.');
        }
        if ($newPassword === '' || $confirmPassword === '') {
            throw new BadRequestException('Both password fields are required.');
        }
        if ($newPassword !== $confirmPassword) {
            throw new BadRequestException('Passwords do not match.');
        }
        if (strlen($newPassword) < 8) {
            throw new BadRequestException('Password must be at least 8 characters long.');
        }

        $tokenRow = $this->users->findRememberToken($selector);
        if (!$tokenRow) {
            throw new BadRequestException('This password reset link is invalid or has already been used.');
        }
        if (strtotime((string)$tokenRow['expires']) < time()) {
            $this->users->deleteTokenById((int)$tokenRow['id']);
            throw new BadRequestException('This reset link has expired. Please request a new one.');
        }
        if (!hash_equals((string)$tokenRow['hashed_validator'], hashToken($validator))) {
            throw new BadRequestException('Security verification failed for this reset link.');
        }

        $userId = (int)$tokenRow['user_id'];
        $this->users->beginTransaction();
        $this->users->updatePassword($userId, password_hash($newPassword, PASSWORD_DEFAULT));
        $this->users->deleteTokensForUser($userId);
        $this->users->commit();
    }

    public function handleOtp(int $userId, string $action, string $channel): array
    {
        if (!in_array($channel, ['email', 'phone'], true)) {
            throw new BadRequestException('Verification channel must be email or phone.');
        }
        $user = $this->users->findForSession($userId);
        if (!$user) {
            throw new NotFoundException('Account not found.');
        }
        $target = $channel === 'email'
            ? strtolower(trim((string)($user['email'] ?? '')))
            : trim((string)($user['phone_number'] ?? ''));

        if ($target === '') {
            throw new BadRequestException(
                $channel === 'phone'
                    ? 'Save a phone number in your profile before requesting a phone OTP.'
                    : 'Email address is missing.'
            );
        }

        if ($action === 'send') {
            $alreadyVerified = $channel === 'email' ? (bool)$user['email_verified'] : (bool)$user['phone_verified'];
            if ($alreadyVerified) {
                return ['message' => ucfirst($channel) . ' is already verified.', 'data' => ['already_verified' => true]];
            }
            $lastCreated = $this->users->getLastPendingOtpCreatedAt($userId, $channel);
            if ($lastCreated !== null) {
                $elapsed = time() - strtotime($lastCreated);
                if ($elapsed < 45) {
                    $wait = 45 - $elapsed;
                    throw new TooManyRequestsException("Please wait {$wait}s before requesting another OTP.", ['retry_after' => $wait]);
                }
            }
            $this->users->invalidatePendingOtps($userId, $channel);
            $code = (string)random_int(100000, 999999);
            $expiresAt = gmdate('Y-m-d\TH:i:s\Z', time() + 600);
            $this->users->createOtp($userId, $channel, $target, hashToken($code . ':' . $userId . ':' . $channel), $expiresAt);
            writeSandboxOtpLog($channel, $target, $code);

            $host = $_SERVER['HTTP_HOST'] ?? '';
            $isDev = (envValue('APP_ENV', 'development') === 'development')
                || str_contains($host, 'localhost')
                || str_contains($host, '127.0.0.1');

            return [
                'message' => "6-digit verification code sent via sandbox {$channel} adapter.",
                'data' => [
                    'channel' => $channel,
                    'target' => $target,
                    'expires_at' => $expiresAt,
                    'cooldown_seconds' => 45,
                    'sandbox_mode' => true,
                    'debug_otp' => $isDev ? $code : null,
                ],
            ];
        }

        throw new BadRequestException('Invalid action.');
    }

    public function verifyOtp(int $userId, string $channel, string $rawCode): array
    {
        if (!in_array($channel, ['email', 'phone'], true)) {
            throw new BadRequestException('Verification channel must be email or phone.');
        }
        $user = $this->users->findForSession($userId);
        if (!$user) {
            throw new NotFoundException('Account not found.');
        }
        $target = $channel === 'email'
            ? strtolower(trim((string)($user['email'] ?? '')))
            : trim((string)($user['phone_number'] ?? ''));
        if ($target === '') {
            throw new BadRequestException('Verification target is missing.');
        }

        $code = preg_replace('/\D+/', '', $rawCode) ?? '';
        if (strlen($code) !== 6) {
            throw new BadRequestException('Enter the 6-digit verification code.');
        }

        $otp = $this->users->findActiveOtp($userId, $channel, $target);
        if (!$otp) {
            throw new BadRequestException('No active verification code found. Request a new OTP.');
        }
        if (strtotime((string)$otp['expires_at']) < time()) {
            $this->users->consumeOtp((int)$otp['otp_id']);
            throw new BadRequestException('This OTP has expired. Please request a new code.');
        }
        if ((int)$otp['attempts'] >= (int)$otp['max_attempts']) {
            $this->users->consumeOtp((int)$otp['otp_id']);
            throw new TooManyRequestsException('Too many failed attempts. Please request a new OTP.');
        }
        if (!hash_equals((string)$otp['code_hash'], hashToken($code . ':' . $userId . ':' . $channel))) {
            $this->users->incrementOtpAttempts((int)$otp['otp_id']);
            $left = max(0, (int)$otp['max_attempts'] - ((int)$otp['attempts'] + 1));
            throw new BadRequestException("Incorrect code. {$left} attempt(s) remaining.");
        }

        $this->users->beginTransaction();
        $this->users->consumeOtp((int)$otp['otp_id']);
        $this->users->markVerified($userId, $channel);
        $this->users->commit();

        $this->logs->log($userId, "user.{$channel}_verified", 'user', $userId, ['target' => $target]);
        return ['channel' => $channel, 'verified' => true];
    }
}
