<?php
declare(strict_types=1);

class AdminSystemController
{
    private AdminService $admin;

    public function __construct()
    {
        $this->admin = new AdminService();
    }

    public function dashboard(Request $request): Response
    {
        return Response::json(true, 'Dashboard loaded.', $this->admin->getDashboard($request->hasPermission('orders.manage')));
    }

    public function roles(Request $request): Response
    {
        return Response::json(true, 'Roles loaded.', $this->admin->getRolesAndPermissions(!empty($request->query['include_logs'])));
    }

    public function getUsers(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'User details loaded.', $this->admin->getUserDetail((int)$request->query['id']));
        }
        return Response::json(true, 'Users loaded.', $this->admin->getUsers([
            'search' => trim((string)($request->query['search'] ?? '')),
            'role_key' => trim((string)($request->query['role'] ?? 'all')),
        ]));
    }

    public function postUsers(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'set_role') {
            $updated = $this->admin->setUserRole($actorId, (int)$request->input('user_id', 0), trim((string)$request->input('role_key', '')));
            return Response::json(true, "Role updated to {$updated['role_name']}.", $updated);
        }
        if ($action === 'toggle_active') {
            $isActive = filter_var($request->body['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);
            $this->admin->toggleUserActive($actorId, (int)$request->input('user_id', 0), $isActive);
            return Response::json(true, $isActive ? 'Account reactivated.' : 'Account deactivated.', ['is_active' => $isActive]);
        }
        if ($action === 'create_staff') {
            $newId = $this->admin->createStaff($actorId, $request->body);
            return Response::json(true, 'Staff account created successfully.', ['user_id' => $newId], 201);
        }
        throw new BadRequestException('Invalid action.');
    }

    public function getSettings(Request $request): Response
    {
        return Response::json(true, 'Settings loaded.', ['settings' => $this->admin->getSettings()]);
    }

    public function postSettings(Request $request): Response
    {
        $settings = $this->admin->saveSetting(
            $request->requireUserId(),
            trim((string)$request->input('setting_key', '')),
            $request->input('setting_value')
        );
        return Response::json(true, 'Settings saved successfully.', ['settings' => $settings]);
    }
}
