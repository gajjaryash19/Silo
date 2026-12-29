<?php
declare(strict_types=1);

class AuthMiddleware implements MiddlewareInterface
{
    public function handle(Request $request, Closure $next): Response
    {
        secureSessionStart();
        if (!isset($_SESSION['user_id'])) {
            throw new UnauthorizedException();
        }
        $request->setAttribute('user_id', (int)$_SESSION['user_id']);
        return $next($request);
    }
}
