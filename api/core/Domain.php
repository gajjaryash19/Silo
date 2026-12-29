<?php
declare(strict_types=1);

if (!function_exists('sanitizeText')) {
    function sanitizeText(?string $data): string
    {
        return $data === null ? '' : trim($data);
    }
}

if (!function_exists('formatPublicUser')) {
    function formatPublicUser(array $user): array
    {
        $roleKey = $user['role_key'] ?? (!empty($user['is_admin']) ? 'admin' : 'customer');
        $roleName = $user['role_name'] ?? match ($roleKey) {
            'admin' => 'Admin',
            'product_manager' => 'Product Manager',
            'order_support_staff' => 'Order & Support Staff',
            'guest' => 'Guest',
            default => 'Customer',
        };
        $permissions = isset($user['permissions']) && is_array($user['permissions'])
            ? array_values($user['permissions'])
            : [];
        $isAdmin = $roleKey === 'admin';
        $isStaff = $isAdmin || in_array('admin.access', $permissions, true);

        return [
            'id' => (int)$user['id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'phone_number' => $user['phone_number'] ?? null,
            'address' => $user['address'] ?? null,
            'role_id' => isset($user['role_id']) && $user['role_id'] !== null ? (int)$user['role_id'] : null,
            'role_key' => $roleKey,
            'role_name' => $roleName,
            'permissions' => $permissions,
            'is_admin' => $isAdmin,
            'is_staff' => $isStaff,
            'is_active' => array_key_exists('is_active', $user) ? (bool)$user['is_active'] : true,
            'email_verified' => !empty($user['email_verified']),
            'email_verified_at' => $user['email_verified_at'] ?? null,
            'phone_verified' => !empty($user['phone_verified']),
            'phone_verified_at' => $user['phone_verified_at'] ?? null,
            'created_at' => $user['created_at'] ?? null,
        ];
    }
}

if (!function_exists('computeDiscountMeta')) {
    function computeDiscountMeta(float $price, ?float $mrp): array
    {
        if ($mrp === null || $mrp <= $price || $mrp <= 0) {
            return [
                'mrp' => $mrp !== null && $mrp > 0 ? round($mrp, 2) : null,
                'discount_percent' => 0,
                'savings' => 0.0,
            ];
        }
        $savings = round($mrp - $price, 2);
        $pct = (int)round(($savings / $mrp) * 100);
        return [
            'mrp' => round($mrp, 2),
            'discount_percent' => max(0, $pct),
            'savings' => $savings,
        ];
    }
}

if (!function_exists('slugify')) {
    function slugify(string $text): string
    {
        $slug = strtolower(trim($text));
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
        return trim($slug, '-');
    }
}

if (!function_exists('csvSafeCell')) {
    function csvSafeCell(mixed $value): string
    {
        $str = (string)($value ?? '');
        if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $str;
        }
        return $str;
    }
}
