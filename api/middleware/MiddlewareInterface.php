<?php
declare(strict_types=1);

interface MiddlewareInterface
{
    public function handle(Request $request, Closure $next): Response;
}
