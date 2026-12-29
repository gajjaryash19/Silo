<?php
declare(strict_types=1);

class PermissionMiddleware implements MiddlewareInterface
{
    private string $permission;

    public function __construct(string $permission)
    {
        $this->permission = $permission;
    }

    public function handle(Request $request, Closure $next): Response
    {
        $userId = $request->requireUserId();
        $info = (new RoleDao())->getPermissionsForUser($userId);

        if (!$info['is_active']) {
            $_SESSION = [];
            throw new ForbiddenException('Your account has been deactivated. Contact an administrator.', ['login_required' => true]);
        }

        $_SESSION['role_id'] = $info['role_id'];
        $_SESSION['role_key'] = $info['role_key'];
        $_SESSION['role_name'] = $info['role_name'];
        $_SESSION['is_admin'] = $info['is_admin'];
        $_SESSION['permissions'] = $info['permissions'];
        $request->setAttribute('role_info', $info);

        if (!$info['is_admin'] && !in_array($this->permission, $info['permissions'], true)) {
            throw new ForbiddenException("Forbidden. Missing required permission: {$this->permission}.");
        }

        return $next($request);
    }
}
