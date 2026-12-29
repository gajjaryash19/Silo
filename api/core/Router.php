<?php
declare(strict_types=1);

class Router
{
    /** @var array<string, array<string, array{handler: array{0: class-string, 1: string}, middleware: array}>> */
    private array $routes = [];

    public function add(string|array $methods, string $path, array $handler, array $middleware = []): self
    {
        $path = '/' . ltrim($path, '/');
        foreach ((array)$methods as $method) {
            $this->routes[$path][strtoupper($method)] = [
                'handler' => $handler,
                'middleware' => $middleware,
            ];
        }
        return $this;
    }

    public function get(string $path, array $handler, array $middleware = []): self
    {
        return $this->add('GET', $path, $handler, $middleware);
    }

    public function post(string $path, array $handler, array $middleware = []): self
    {
        return $this->add('POST', $path, $handler, $middleware);
    }

    public function delete(string $path, array $handler, array $middleware = []): self
    {
        return $this->add('DELETE', $path, $handler, $middleware);
    }

    public function allRoutes(): array
    {
        return $this->routes;
    }

    public function dispatch(Request $request): Response
    {
        $pathRoutes = $this->routes[$request->path] ?? null;
        if ($pathRoutes === null) {
            throw new NotFoundException("Endpoint not found: {$request->path}");
        }

        $route = $pathRoutes[$request->method] ?? null;
        if ($route === null) {
            $allowed = implode(', ', array_keys($pathRoutes));
            throw new MethodNotAllowedException("Method {$request->method} not allowed. Allowed: {$allowed}.");
        }

        [$controllerClass, $method] = $route['handler'];

        $core = static function (Request $req) use ($controllerClass, $method): Response {
            $controller = new $controllerClass();
            $result = $controller->{$method}($req);
            if ($result instanceof Response) {
                return $result;
            }
            return Response::json(true, 'OK', is_array($result) ? $result : []);
        };

        $pipeline = array_reduce(
            array_reverse($route['middleware']),
            static function (Closure $next, MiddlewareInterface|string $mw): Closure {
                $instance = is_string($mw) ? new $mw() : $mw;
                return static fn(Request $req): Response => $instance->handle($req, $next);
            },
            $core
        );

        return $pipeline($request);
    }
}
