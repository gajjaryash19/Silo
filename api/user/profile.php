<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/RoleModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();
$roleModel = new RoleModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->prepare('
            SELECT u.id, u.full_name, u.email, u.phone_number, u.address, u.role_id, u.is_admin, u.is_active,
                   u.email_verified, u.email_verified_at, u.phone_verified, u.phone_verified_at, u.created_at,
                   COALESCE(r.role_key, CASE WHEN u.is_admin THEN \'admin\' ELSE \'customer\' END) AS role_key,
                   COALESCE(r.role_name, CASE WHEN u.is_admin THEN \'Admin\' ELSE \'Customer\' END) AS role_name
            FROM users u
            LEFT JOIN roles r ON r.role_id = u.role_id
            WHERE u.id = :id
        ');
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonResponse(false, 'User not found.', [], 404);
        }
        $user['permissions'] = $roleModel->getPermissionsByRoleKey((string)$user['role_key']);
        jsonResponse(true, 'Profile loaded.', ['user' => formatPublicUser($user)]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'update_profile') {
        $fullName = sanitizeText((string)($data['full_name'] ?? ''));
        $phone = sanitizeText((string)($data['phone_number'] ?? ''));
        $address = sanitizeText((string)($data['address'] ?? ''));

        if ($fullName === '') {
            jsonResponse(false, 'Full name is required.', [], 400);
        }

        $curStmt = $db->prepare('SELECT phone_number FROM users WHERE id = :id');
        $curStmt->execute(['id' => $userId]);
        $oldPhone = trim((string)($curStmt->fetchColumn() ?: ''));
        $phoneChanged = $oldPhone !== $phone;

        $stmt = $db->prepare('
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
        $user = $stmt->fetch();
        $roleInfo = $roleModel->getPermissionsForUser($userId);
        $user['role_key'] = $roleInfo['role_key'];
        $user['role_name'] = $roleInfo['role_name'];
        $user['permissions'] = $roleInfo['permissions'];
        $_SESSION['full_name'] = $user['full_name'];
        jsonResponse(true, 'Profile updated successfully!', ['user' => formatPublicUser($user)]);
    }

    if ($action === 'change_password') {
        $currentPassword = (string)($data['current_password'] ?? '');
        $newPassword = (string)($data['new_password'] ?? '');
        $confirmPassword = (string)($data['confirm_new_password'] ?? $data['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            jsonResponse(false, 'All password fields are required.', [], 400);
        }
        if ($newPassword !== $confirmPassword) {
            jsonResponse(false, 'New passwords do not match.', [], 400);
        }
        if (strlen($newPassword) < 8) {
            jsonResponse(false, 'New password must be at least 8 characters long.', [], 400);
        }

        $stmt = $db->prepare('SELECT password FROM users WHERE id = :id');
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($currentPassword, $user['password'])) {
            jsonResponse(false, 'Current password is incorrect.', [], 400);
        }

        $db->prepare('UPDATE users SET password = :pw WHERE id = :id')->execute([
            'pw' => password_hash($newPassword, PASSWORD_DEFAULT),
            'id' => $userId,
        ]);
        jsonResponse(true, 'Password updated successfully!');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Profile API error: ' . $e->getMessage());
    if ($e->getCode() === '23505') {
        jsonResponse(false, 'That phone number is already associated with another account.', [], 400);
    }
    jsonResponse(false, 'Database error while updating profile.', [], 500);
}
