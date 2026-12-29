<?php
declare(strict_types=1);

class CsrfMiddleware implements MiddlewareInterface
{
    public function handle(Request $request, Closure $next): Response
    {
        secureSessionStart();
        $token = $request->header('x-csrf-token') ?? $request->input('csrf_token');
        if ($token === null || !validateCSRFToken((string)$token)) {
            throw new ForbiddenException('Invalid or missing CSRF token. Request blocked.');
        }
        return $next($request);
    }
}
