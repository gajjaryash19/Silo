<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/models/RoleModel.php';

AuthMiddleware::requireMethod('GET');
AuthMiddleware::requirePermission('roles.manage');

try {
    $model = new RoleModel();
    $includeLogs = !empty($_GET['include_logs']);
    $payload = [
        'roles' => $model->getAllRoles(),
        'permissions' => $model->getAllPermissions(),
    ];
    if ($includeLogs) {
        $payload['activity_logs'] = $model->getRecentLogs(30);
    }
    jsonResponse(true, 'Roles loaded.', $payload);
} catch (PDOException $e) {
    error_log('Admin roles error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load roles and permissions.', [], 500);
}
