<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->prepare('SELECT id, full_name, email, phone_number, address, is_admin, created_at FROM users WHERE id = :id');
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonResponse(false, 'User not found.', [], 404);
        }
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

        $stmt = $db->prepare('
            UPDATE users
            SET full_name = :full_name, phone_number = NULLIF(:phone, \'\'), address = :address
            WHERE id = :id
            RETURNING id, full_name, email, phone_number, address, is_admin, created_at
        ');
        $stmt->execute([
            'full_name' => $fullName,
            'phone' => $phone,
            'address' => $address,
            'id' => $userId,
        ]);
        $user = $stmt->fetch();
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
