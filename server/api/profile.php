<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

// 1. Verify CSRF
AuthMiddleware::checkCSRF();

// 2. Require authentication (must be logged in)
if (!isset($_SESSION['user_id'])) {
    jsonResponse(false, 'You must be signed in to perform this action.', [], 401);
}

$userId = $_SESSION['user_id'];
$action = isset($_POST['action']) ? trim($_POST['action']) : '';

try {
    $db = getDatabaseConnection();

    if ($action === 'update_profile') {
        $fullName = isset($_POST['full_name']) ? trim(sanitizeInput($_POST['full_name'])) : '';
        $phoneNumber = isset($_POST['phone_number']) ? trim(sanitizeInput($_POST['phone_number'])) : '';
        $address = isset($_POST['address']) ? trim(sanitizeInput($_POST['address'])) : '';

        if (empty($fullName)) {
            jsonResponse(false, 'Full Name is required.', [], 400);
        }

        // Update database
        $stmt = $db->prepare("
            UPDATE users 
            SET full_name = :full_name, phone_number = :phone_number, address = :address 
            WHERE id = :id
        ");
        $stmt->execute([
            'full_name' => $fullName,
            'phone_number' => $phoneNumber,
            'address' => $address,
            'id' => $userId
        ]);

        // Refresh session details
        $_SESSION['full_name'] = $fullName;

        jsonResponse(true, 'Profile details updated successfully!');

    } elseif ($action === 'change_password') {
        $currentPassword = isset($_POST['current_password']) ? $_POST['current_password'] : '';
        $newPassword = isset($_POST['new_password']) ? $_POST['new_password'] : '';
        $confirmPassword = isset($_POST['confirm_new_password']) ? $_POST['confirm_new_password'] : '';

        if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
            jsonResponse(false, 'All password fields are required.', [], 400);
        }

        if ($newPassword !== $confirmPassword) {
            jsonResponse(false, 'New password and confirmation do not match.', [], 400);
        }

        if (strlen($newPassword) < 6) {
            jsonResponse(false, 'New password must be at least 6 characters long.', [], 400);
        }

        // Fetch current password hash from DB
        $stmt = $db->prepare("SELECT password FROM users WHERE id = :id");
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($currentPassword, $user['password'])) {
            jsonResponse(false, 'Current password is incorrect.', [], 400);
        }

        // Hash and update password
        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $updateStmt = $db->prepare("UPDATE users SET password = :password WHERE id = :id");
        $updateStmt->execute([
            'password' => $newHash,
            'id' => $userId
        ]);

        jsonResponse(true, 'Password updated successfully!');

    } else {
        jsonResponse(false, 'Invalid action specified.', [], 400);
    }

} catch (PDOException $e) {
    error_log("Profile API DB error: " . $e->getMessage());
    jsonResponse(false, 'A database error occurred. Please try again.', [], 500);
}
