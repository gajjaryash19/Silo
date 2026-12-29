<?php
declare(strict_types=1);

class UserDao extends BaseDao
{
    public function findForSession(int $userId): array|false
    {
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
        $stmt->execute(['id' => $userId]);
        return $stmt->fetch();
    }

    public function findByEmail(string $email): array|false
    {
        $stmt = $this->db->prepare('
            SELECT u.*,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE LOWER(u.email) = LOWER(:email)
        ');
        $stmt->execute(['email' => $email]);
        return $stmt->fetch();
    }

    public function findIdByEmail(string $email): ?int
    {
        $stmt = $this->db->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(:email)');
        $stmt->execute(['email' => $email]);
        $id = $stmt->fetchColumn();
        return $id !== false ? (int)$id : null;
    }

    public function getPasswordHash(int $userId): ?string
    {
        $stmt = $this->db->prepare('SELECT password FROM users WHERE id = :id');
        $stmt->execute(['id' => $userId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (string)$val : null;
    }

    public function getPhoneNumber(int $userId): string
    {
        $stmt = $this->db->prepare('SELECT phone_number FROM users WHERE id = :id');
        $stmt->execute(['id' => $userId]);
        return trim((string)($stmt->fetchColumn() ?: ''));
    }

    public function createCustomer(string $fullName, string $email, string $passwordHash, string $phone, ?int $roleId): array
    {
        $stmt = $this->db->prepare('
            INSERT INTO users (full_name, email, password, phone_number, role_id, is_admin, is_active)
            VALUES (:full_name, :email, :password, NULLIF(:phone, \'\'), :role_id, FALSE, TRUE)
            RETURNING id, full_name, email, phone_number, address, role_id, is_admin, is_active,
                      email_verified, email_verified_at, phone_verified, phone_verified_at, created_at
        ');
        $stmt->execute([
            'full_name' => $fullName,
            'email' => $email,
            'password' => $passwordHash,
            'phone' => $phone,
            'role_id' => $roleId,
        ]);
        return $stmt->fetch();
    }

    public function createStaff(string $fullName, string $email, string $passwordHash, int $roleId, bool $isAdmin, ?string $phone = null): int
    {
        $stmt = $this->db->prepare('
            INSERT INTO users (full_name, email, password, phone_number, role_id, is_admin, is_active)
            VALUES (:full_name, :email, :password, NULLIF(:phone, \'\'), :role_id, :is_admin, TRUE)
            RETURNING id
        ');
        $stmt->bindValue('full_name', $fullName);
        $stmt->bindValue('email', strtolower($email));
        $stmt->bindValue('password', $passwordHash);
        $stmt->bindValue('phone', $phone ?? '');
        $stmt->bindValue('role_id', $roleId, PDO::PARAM_INT);
        $stmt->bindValue('is_admin', $isAdmin, PDO::PARAM_BOOL);
        $stmt->execute();
        return (int)$stmt->fetchColumn();
    }

    public function updateProfile(int $userId, string $fullName, string $phone, string $address, bool $phoneChanged): array
    {
        $stmt = $this->db->prepare('
            UPDATE users
            SET full_name = :full_name,
                phone_number = NULLIF(:phone, \'\'),
                address = :address,
                phone_verified = CASE WHEN :phone_changed THEN FALSE ELSE phone_verified END,
                phone_verified_at = CASE WHEN :phone_changed2 THEN NULL ELSE phone_verified_at END
            WHERE id = :id
            RETURNING id, full_name, email, phone_number, address, role_id, is_admin, is_active,
                      email_verified, email_verified_at, phone_verified, phone_verified_at, created_at
        ');
        $stmt->bindValue('full_name', $fullName);
        $stmt->bindValue('phone', $phone);
        $stmt->bindValue('address', $address);
        $stmt->bindValue('phone_changed', $phoneChanged, PDO::PARAM_BOOL);
        $stmt->bindValue('phone_changed2', $phoneChanged, PDO::PARAM_BOOL);
        $stmt->bindValue('id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetch();
    }

    public function updatePassword(int $userId, string $passwordHash): void
    {
        $this->db->prepare('UPDATE users SET password = :pw WHERE id = :id')->execute([
            'pw' => $passwordHash,
            'id' => $userId,
        ]);
    }

    public function markVerified(int $userId, string $channel): void
    {
        if ($channel === 'email') {
            $this->db->prepare('UPDATE users SET email_verified = TRUE, email_verified_at = CURRENT_TIMESTAMP WHERE id = :id')
                ->execute(['id' => $userId]);
        } else {
            $this->db->prepare('UPDATE users SET phone_verified = TRUE, phone_verified_at = CURRENT_TIMESTAMP WHERE id = :id')
                ->execute(['id' => $userId]);
        }
    }

    public function getAll(array $filters = []): array
    {
        $sql = '
            SELECT u.id, u.full_name, u.email, u.phone_number, u.role_id, u.is_admin, u.is_active, u.created_at,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name,
                   (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
                   (SELECT COALESCE(SUM(CASE WHEN o.status NOT IN (\'Cancelled\', \'Rejected\') THEN o.total_amount ELSE 0 END), 0)
                    FROM orders o WHERE o.user_id = u.id) AS total_spent
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE 1=1
        ';
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (u.full_name ILIKE :search1 OR u.email ILIKE :search2 OR u.phone_number ILIKE :search3)';
            $term = '%' . $filters['search'] . '%';
            $params['search1'] = $term;
            $params['search2'] = $term;
            $params['search3'] = $term;
        }
        if (!empty($filters['role_key']) && $filters['role_key'] !== 'all') {
            $sql .= ' AND COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) = :role_key';
            $params['role_key'] = $filters['role_key'];
        }

        $sql .= ' ORDER BY u.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return array_map(fn($u) => [
            'id' => (int)$u['id'],
            'full_name' => $u['full_name'],
            'email' => $u['email'],
            'phone_number' => $u['phone_number'] ?? '',
            'role_id' => $u['role_id'] !== null ? (int)$u['role_id'] : null,
            'role_key' => $u['role_key'],
            'role_name' => $u['role_name'],
            'is_admin' => $u['role_key'] === 'admin',
            'is_active' => (bool)($u['is_active'] ?? true),
            'order_count' => (int)$u['order_count'],
            'total_spent' => (float)$u['total_spent'],
            'created_at' => $u['created_at'],
        ], $stmt->fetchAll());
    }

    public function findDetail(int $userId): array|false
    {
        $user = $this->findForSession($userId);
        if (!$user) {
            return false;
        }

        $statsStmt = $this->db->prepare("
            SELECT COUNT(*) AS total_orders,
                   COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Rejected') THEN total_amount ELSE 0 END), 0) AS total_spent
            FROM orders WHERE user_id = :id
        ");
        $statsStmt->execute(['id' => $userId]);
        $stats = $statsStmt->fetch();

        $wishCountStmt = $this->db->prepare('SELECT COUNT(*) FROM wishlist WHERE user_id = :id');
        $wishCountStmt->execute(['id' => $userId]);

        $revCountStmt = $this->db->prepare('SELECT COUNT(*) FROM reviews WHERE user_id = :id');
        $revCountStmt->execute(['id' => $userId]);

        $ordersStmt = $this->db->prepare('SELECT * FROM orders WHERE user_id = :id ORDER BY order_date DESC LIMIT 20');
        $ordersStmt->execute(['id' => $userId]);
        $orders = array_map(fn($o) => [
            'order_id' => (int)$o['order_id'],
            'order_date' => $o['order_date'],
            'total_amount' => (float)$o['total_amount'],
            'status' => $o['status'],
            'payment_method' => $o['payment_method'],
        ], $ordersStmt->fetchAll());

        $reviewsStmt = $this->db->prepare('
            SELECT r.*, p.product_name
            FROM reviews r
            JOIN products p ON r.product_id = p.product_id
            WHERE r.user_id = :id
            ORDER BY r.created_at DESC LIMIT 20
        ');
        $reviewsStmt->execute(['id' => $userId]);
        $reviews = array_map(fn($r) => [
            'review_id' => (int)$r['review_id'],
            'product_id' => (int)$r['product_id'],
            'product_name' => $r['product_name'],
            'rating' => (int)$r['rating'],
            'comment' => $r['comment'] ?? '',
            'status' => $r['status'],
            'created_at' => $r['created_at'],
        ], $reviewsStmt->fetchAll());

        $wishStmt = $this->db->prepare('
            SELECT w.*, p.product_name
            FROM wishlist w
            JOIN products p ON w.product_id = p.product_id
            WHERE w.user_id = :id
            ORDER BY w.added_at DESC LIMIT 20
        ');
        $wishStmt->execute(['id' => $userId]);
        $wishlist = array_map(fn($w) => [
            'wishlist_item_id' => (int)$w['wishlist_item_id'],
            'product_id' => (int)$w['product_id'],
            'product_name' => $w['product_name'],
            'added_at' => $w['added_at'],
        ], $wishStmt->fetchAll());

        return [
            'user' => [
                'id' => (int)$user['id'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'phone_number' => $user['phone_number'] ?? '',
                'address' => $user['address'] ?? '',
                'role_id' => $user['role_id'] !== null ? (int)$user['role_id'] : null,
                'role_key' => $user['role_key'],
                'role_name' => $user['role_name'],
                'is_admin' => $user['role_key'] === 'admin',
                'is_active' => (bool)($user['is_active'] ?? true),
                'created_at' => $user['created_at'],
            ],
            'stats' => [
                'total_orders' => (int)$stats['total_orders'],
                'total_spent' => (float)$stats['total_spent'],
                'wishlist_count' => (int)$wishCountStmt->fetchColumn(),
                'reviews_count' => (int)$revCountStmt->fetchColumn(),
            ],
            'orders' => $orders,
            'reviews' => $reviews,
            'wishlist' => $wishlist,
        ];
    }

    public function updateRole(int $userId, int $roleId, bool $isAdmin): void
    {
        $stmt = $this->db->prepare('UPDATE users SET role_id = :rid, is_admin = :is_admin WHERE id = :id');
        $stmt->bindValue('rid', $roleId, PDO::PARAM_INT);
        $stmt->bindValue('is_admin', $isAdmin, PDO::PARAM_BOOL);
        $stmt->bindValue('id', $userId, PDO::PARAM_INT);
        $stmt->execute();
    }

    public function updateActiveStatus(int $userId, bool $isActive): void
    {
        $stmt = $this->db->prepare('UPDATE users SET is_active = :active WHERE id = :id');
        $stmt->bindValue('active', $isActive, PDO::PARAM_BOOL);
        $stmt->bindValue('id', $userId, PDO::PARAM_INT);
        $stmt->execute();
    }

    public function countAll(): int
    {
        return (int)$this->db->query('SELECT COUNT(*) FROM users')->fetchColumn();
    }

    public function getCustomerReportRows(): array
    {
        return $this->db->query("
            SELECT u.id, u.full_name, u.email, u.phone_number,
                   COALESCE(r.role_name, 'Customer'), u.email_verified, u.phone_verified,
                   (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id),
                   (SELECT COALESCE(SUM(total_amount), 0) FROM orders o WHERE o.user_id = u.id AND o.status NOT IN ('Cancelled','Rejected','Returned')),
                   u.created_at
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            ORDER BY u.created_at DESC
        ")->fetchAll(PDO::FETCH_NUM);
    }

    public function getReportStats(): array
    {
        return [
            'total_customers' => (int)$this->db->query('SELECT COUNT(*) FROM users WHERE is_admin = FALSE')->fetchColumn(),
            'verified_emails' => (int)$this->db->query('SELECT COUNT(*) FROM users WHERE email_verified = TRUE')->fetchColumn(),
        ];
    }

    // Tokens (remember-me & password reset)
    public function findRememberToken(string $selector): array|false
    {
        $stmt = $this->db->prepare('SELECT * FROM user_tokens WHERE selector = :selector');
        $stmt->execute(['selector' => $selector]);
        return $stmt->fetch();
    }

    public function createUserToken(int $userId, string $selector, string $hashedValidator, string $expires): void
    {
        $this->db->prepare('
            INSERT INTO user_tokens (user_id, selector, hashed_validator, expires)
            VALUES (:uid, :selector, :hashed, :expires)
        ')->execute([
            'uid' => $userId,
            'selector' => $selector,
            'hashed' => $hashedValidator,
            'expires' => $expires,
        ]);
    }

    public function rotateRememberToken(int $tokenId, string $hashedValidator): void
    {
        $this->db->prepare('UPDATE user_tokens SET hashed_validator = :h WHERE id = :id')
            ->execute(['h' => $hashedValidator, 'id' => $tokenId]);
    }

    public function deleteTokenById(int $tokenId): void
    {
        $this->db->prepare('DELETE FROM user_tokens WHERE id = :id')->execute(['id' => $tokenId]);
    }

    public function deleteTokenBySelector(string $selector): void
    {
        $this->db->prepare('DELETE FROM user_tokens WHERE selector = :s')->execute(['s' => $selector]);
    }

    public function deleteTokensForUser(int $userId): void
    {
        $this->db->prepare('DELETE FROM user_tokens WHERE user_id = :uid')->execute(['uid' => $userId]);
    }

    // OTP verifications
    public function getLastPendingOtpCreatedAt(int $userId, string $channel): ?string
    {
        $stmt = $this->db->prepare('
            SELECT created_at FROM otp_verifications
            WHERE user_id = :uid AND channel = :ch AND consumed_at IS NULL
            ORDER BY created_at DESC LIMIT 1
        ');
        $stmt->execute(['uid' => $userId, 'ch' => $channel]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (string)$val : null;
    }

    public function invalidatePendingOtps(int $userId, string $channel): void
    {
        $this->db->prepare('
            UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP
            WHERE user_id = :uid AND channel = :ch AND consumed_at IS NULL
        ')->execute(['uid' => $userId, 'ch' => $channel]);
    }

    public function createOtp(int $userId, string $channel, string $target, string $codeHash, string $expiresAt): void
    {
        $this->db->prepare("
            INSERT INTO otp_verifications (user_id, channel, target, purpose, code_hash, expires_at)
            VALUES (:uid, :ch, :target, 'verify_contact', :hash, :exp)
        ")->execute([
            'uid' => $userId,
            'ch' => $channel,
            'target' => $target,
            'hash' => $codeHash,
            'exp' => $expiresAt,
        ]);
    }

    public function findActiveOtp(int $userId, string $channel, string $target): array|false
    {
        $stmt = $this->db->prepare('
            SELECT * FROM otp_verifications
            WHERE user_id = :uid AND channel = :ch AND target = :target AND consumed_at IS NULL
            ORDER BY created_at DESC LIMIT 1
        ');
        $stmt->execute(['uid' => $userId, 'ch' => $channel, 'target' => $target]);
        return $stmt->fetch();
    }

    public function consumeOtp(int $otpId): void
    {
        $this->db->prepare('UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP WHERE otp_id = :id')
            ->execute(['id' => $otpId]);
    }

    public function incrementOtpAttempts(int $otpId): void
    {
        $this->db->prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE otp_id = :id')
            ->execute(['id' => $otpId]);
    }
}
