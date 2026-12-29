<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/models/UserModel.php';
require_once dirname(__DIR__) . '/models/RoleModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('users.view');

$model = new UserModel();
$roleModel = new RoleModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $detail = $model->findDetail((int)$_GET['id']);
            if (!$detail) {
                jsonResponse(false, 'User not found.', [], 404);
            }
            jsonResponse(true, 'User details loaded.', array_merge($detail, [
                'roles' => $roleModel->getAllRoles(),
            ]));
        }
        $users = $model->getAll([
            'search' => trim((string)($_GET['search'] ?? '')),
            'role_key' => trim((string)($_GET['role'] ?? 'all')),
        ]);
        jsonResponse(true, 'Users loaded.', [
            'users' => $users,
            'roles' => $roleModel->getAllRoles(),
        ]);
    }

    AuthMiddleware::requirePermission('roles.manage');
    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'set_role') {
        $targetId = (int)($data['user_id'] ?? 0);
        $roleKey = trim((string)($data['role_key'] ?? ''));
        if ($targetId <= 0 || $roleKey === '') {
            jsonResponse(false, 'User ID and role are required.', [], 400);
        }
        if ($targetId === $actorId && $roleKey !== 'admin') {
            jsonResponse(false, 'You cannot remove your own Admin role.', [], 400);
        }
        $updated = $model->updateRole($targetId, $roleKey);
        if (!$updated) {
            jsonResponse(false, 'Invalid role selected.', [], 400);
        }
        logActivity($actorId, 'user.role_updated', 'user', $targetId, ['role_key' => $updated['role_key']]);
        jsonResponse(true, "Role updated to {$updated['role_name']}.", $updated);
    }

    if ($action === 'toggle_active') {
        $targetId = (int)($data['user_id'] ?? 0);
        $isActive = filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);
        if ($targetId <= 0) {
            jsonResponse(false, 'Invalid user ID.', [], 400);
        }
        if ($targetId === $actorId && !$isActive) {
            jsonResponse(false, 'You cannot deactivate your own account.', [], 400);
        }
        $model->updateActiveStatus($targetId, $isActive);
        logActivity($actorId, $isActive ? 'user.activated' : 'user.deactivated', 'user', $targetId);
        jsonResponse(true, $isActive ? 'Account reactivated.' : 'Account deactivated.', [
            'is_active' => $isActive,
        ]);
    }

    if ($action === 'create_staff') {
        $fullName = sanitizeText((string)($data['full_name'] ?? ''));
        $email = strtolower(sanitizeText((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');
        $phone = sanitizeText((string)($data['phone_number'] ?? ''));
        $roleKey = trim((string)($data['role_key'] ?? ''));

        if ($fullName === '' || $email === '' || $password === '' || $roleKey === '') {
            jsonResponse(false, 'Full name, email, password, and role are required.', [], 400);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(false, 'Invalid email address format.', [], 400);
        }
        if (strlen($password) < 8) {
            jsonResponse(false, 'Temporary password must be at least 8 characters.', [], 400);
        }
        if (!in_array($roleKey, ['admin', 'product_manager', 'order_support_staff'], true)) {
            jsonResponse(false, 'Select a valid staff role.', [], 400);
        }

        $db = getDatabaseConnection();
        $dup = $db->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(:email)');
        $dup->execute(['email' => $email]);
        if ($dup->fetch()) {
            jsonResponse(false, 'An account with this email already exists.', [], 400);
        }

        $newId = $model->createStaffUser($fullName, $email, $password, $roleKey, $phone);
        logActivity($actorId, 'staff.created', 'user', $newId, ['email' => $email, 'role_key' => $roleKey]);
        jsonResponse(true, 'Staff account created successfully.', ['user_id' => $newId], 201);
    }

    // Legacy compatibility action
    if ($action === 'toggle_admin') {
        $targetId = (int)($data['user_id'] ?? 0);
        $isAdmin = filter_var($data['is_admin'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if ($targetId <= 0) {
            jsonResponse(false, 'Invalid user ID.', [], 400);
        }
        if ($targetId === $actorId && !$isAdmin) {
            jsonResponse(false, 'You cannot remove your own administrator access.', [], 400);
        }
        $updated = $model->updateRole($targetId, $isAdmin ? 'admin' : 'customer');
        logActivity($actorId, 'user.role_updated', 'user', $targetId, ['role_key' => $updated['role_key'] ?? 'customer']);
        jsonResponse(true, $isAdmin ? 'User promoted to administrator.' : 'Administrator access removed.', [
            'is_admin' => $isAdmin,
            'role_key' => $updated['role_key'] ?? 'customer',
            'role_name' => $updated['role_name'] ?? 'Customer',
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin users error: ' . $e->getMessage());
    if ($e->getCode() === '23505') {
        jsonResponse(false, 'Email or phone number is already in use.', [], 400);
    }
    jsonResponse(false, 'Database error while managing users.', [], 500);
} catch (InvalidArgumentException $e) {
    jsonResponse(false, $e->getMessage(), [], 400);
}
