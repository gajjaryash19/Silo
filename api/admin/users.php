<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/models/UserModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$adminId = AuthMiddleware::requireAdmin();

$model = new UserModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $detail = $model->findDetail((int)$_GET['id']);
            if (!$detail) {
                jsonResponse(false, 'User not found.', [], 404);
            }
            jsonResponse(true, 'User details loaded.', $detail);
        }
        $users = $model->getAll(['search' => trim((string)($_GET['search'] ?? ''))]);
        jsonResponse(true, 'Users loaded.', ['users' => $users]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'toggle_admin') {
        $targetId = (int)($data['user_id'] ?? 0);
        $isAdmin = filter_var($data['is_admin'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if ($targetId <= 0) {
            jsonResponse(false, 'Invalid user ID.', [], 400);
        }
        if ($targetId === $adminId && !$isAdmin) {
            jsonResponse(false, 'You cannot remove your own administrator access.', [], 400);
        }
        $model->updateAdminStatus($targetId, $isAdmin);
        jsonResponse(true, $isAdmin ? 'User promoted to administrator.' : 'Administrator access removed.', [
            'is_admin' => $isAdmin,
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin users error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while managing users.', [], 500);
}
