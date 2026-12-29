<?php
declare(strict_types=1);

class AccountService
{
    private UserDao $users;
    private RoleDao $roles;
    private CartDao $carts;
    private ProductDao $products;
    private AddressDao $addresses;
    private NotificationDao $notifications;

    public function __construct()
    {
        $this->users = new UserDao();
        $this->roles = new RoleDao();
        $this->carts = new CartDao();
        $this->products = new ProductDao();
        $this->addresses = new AddressDao();
        $this->notifications = new NotificationDao();
    }

    public function getProfile(int $userId): array
    {
        $user = $this->users->findForSession($userId);
        if (!$user) {
            throw new NotFoundException('User not found.');
        }
        $user['permissions'] = $this->roles->getPermissionsByRoleKey((string)$user['role_key']);
        return formatPublicUser($user);
    }

    public function updateProfile(int $userId, array $data): array
    {
        $fullName = sanitizeText((string)($data['full_name'] ?? ''));
        $phone = sanitizeText((string)($data['phone_number'] ?? ''));
        $address = sanitizeText((string)($data['address'] ?? ''));

        if ($fullName === '') {
            throw new BadRequestException('Full name is required.');
        }

        $oldPhone = $this->users->getPhoneNumber($userId);
        try {
            $user = $this->users->updateProfile($userId, $fullName, $phone, $address, $oldPhone !== $phone);
        } catch (PDOException $e) {
            if ((string)$e->getCode() === '23505') {
                throw new BadRequestException('That phone number is already associated with another account.');
            }
            throw $e;
        }

        $roleInfo = $this->roles->getPermissionsForUser($userId);
        $user['role_key'] = $roleInfo['role_key'];
        $user['role_name'] = $roleInfo['role_name'];
        $user['permissions'] = $roleInfo['permissions'];
        $_SESSION['full_name'] = $user['full_name'];
        return formatPublicUser($user);
    }

    public function changePassword(int $userId, array $data): void
    {
        $currentPassword = (string)($data['current_password'] ?? '');
        $newPassword = (string)($data['new_password'] ?? '');
        $confirmPassword = (string)($data['confirm_new_password'] ?? $data['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            throw new BadRequestException('All password fields are required.');
        }
        if ($newPassword !== $confirmPassword) {
            throw new BadRequestException('New passwords do not match.');
        }
        if (strlen($newPassword) < 8) {
            throw new BadRequestException('New password must be at least 8 characters long.');
        }

        $hash = $this->users->getPasswordHash($userId);
        if ($hash === null || !password_verify($currentPassword, $hash)) {
            throw new BadRequestException('Current password is incorrect.');
        }

        $this->users->updatePassword($userId, password_hash($newPassword, PASSWORD_DEFAULT));
    }

    public function getWishlist(int $userId): array
    {
        return $this->carts->getWishlistItems($userId);
    }

    public function toggleWishlist(int $userId, int $productId): bool
    {
        if ($productId <= 0) {
            throw new BadRequestException('Invalid product selection.');
        }
        if (!$this->products->exists($productId)) {
            throw new NotFoundException('Product not found.');
        }
        $existingId = $this->carts->findWishlistItemId($userId, $productId);
        if ($existingId !== null) {
            $this->carts->removeWishlistItem($existingId);
            return false;
        }
        $this->carts->addWishlistItem($userId, $productId);
        return true;
    }

    public function getAddresses(int $userId): array
    {
        $states = [];
        foreach (CheckoutService::GST_STATES as $code => $name) {
            $states[] = ['code' => $code, 'name' => $name];
        }
        return [
            'addresses' => $this->addresses->findByUser($userId),
            'states' => $states,
        ];
    }

    public function saveAddress(int $userId, array $data): int
    {
        $id = (int)($data['address_id'] ?? 0);
        $label = sanitizeText((string)($data['label'] ?? 'Home')) ?: 'Home';
        $name = sanitizeText((string)($data['recipient_name'] ?? ''));
        $phone = sanitizeText((string)($data['phone'] ?? ''));
        $line = sanitizeText((string)($data['address_line'] ?? ''));
        $city = sanitizeText((string)($data['city'] ?? ''));
        $stateCode = trim((string)($data['state_code'] ?? ''));
        $stateName = sanitizeText((string)($data['state_name'] ?? CheckoutService::getStateName($stateCode)));
        $pincode = preg_replace('/\D+/', '', (string)($data['pincode'] ?? '')) ?? '';
        $isDefault = filter_var($data['is_default'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($name === '' || $phone === '' || $line === '' || $city === '' || strlen($pincode) !== 6) {
            throw new BadRequestException('Name, phone, street address, city, and 6-digit PIN code are required.');
        }

        $this->addresses->beginTransaction();
        if ($isDefault) {
            $this->addresses->clearDefaultForUser($userId);
        }
        $outId = $this->addresses->upsert($userId, $id, [
            'label' => $label,
            'recipient_name' => $name,
            'phone' => $phone,
            'address_line' => $line,
            'city' => $city,
            'state_name' => $stateName,
            'state_code' => $stateCode,
            'pincode' => $pincode,
            'is_default' => $isDefault,
        ]);
        $this->addresses->commit();
        return $outId;
    }

    public function deleteAddress(int $userId, int $addressId): void
    {
        if ($addressId <= 0) {
            throw new BadRequestException('Invalid address ID.');
        }
        $this->addresses->deleteForUser($userId, $addressId);
    }

    public function getNotifications(int $userId): array
    {
        $rows = $this->notifications->getForUser($userId, 60);
        $unread = 0;
        $notifications = [];
        foreach ($rows as $r) {
            $isRead = (bool)$r['is_read'];
            if (!$isRead) {
                $unread++;
            }
            $notifications[] = [
                'notification_id' => (int)$r['notification_id'],
                'category' => $r['category'],
                'title' => $r['title'],
                'message' => $r['message'],
                'link_url' => $r['link_url'] ?? '',
                'is_read' => $isRead,
                'created_at' => $r['created_at'],
            ];
        }
        return ['notifications' => $notifications, 'unread_count' => $unread];
    }

    public function markNotificationRead(int $userId, int $notificationId): void
    {
        if ($notificationId <= 0) {
            throw new BadRequestException('Invalid notification ID.');
        }
        $this->notifications->markRead($userId, $notificationId);
    }

    public function markAllNotificationsRead(int $userId): void
    {
        $this->notifications->markAllRead($userId);
    }
}
