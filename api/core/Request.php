<?php
declare(strict_types=1);

class Request
{
    public string $method;
    public string $path;
    public array $query;
    public array $body;
    public array $files;
    public array $headers;
    public array $attributes = [];

    public function __construct(
        string $method,
        string $path,
        array $query = [],
        array $body = [],
        array $files = [],
        array $headers = []
    ) {
        $this->method = strtoupper($method);
        $this->path = $path;
        $this->query = $query;
        $this->body = $body;
        $this->files = $files;
        $this->headers = array_change_key_case($headers, CASE_LOWER);
    }

    public static function fromGlobals(): self
    {
        $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $rawUri = (string)($_SERVER['REQUEST_URI'] ?? '/');
        $uriPath = parse_url($rawUri, PHP_URL_PATH) ?: '/';
        $uriPath = str_replace('\\', '/', $uriPath);

        $scriptDir = str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '')));
        $scriptDir = rtrim($scriptDir, '/');

        if ($scriptDir !== '' && $scriptDir !== '/' && str_starts_with($uriPath, $scriptDir)) {
            $routePath = substr($uriPath, strlen($scriptDir));
        } elseif (($pos = strpos($uriPath, '/api/')) !== false) {
            $routePath = substr($uriPath, $pos + 4);
        } elseif ($uriPath === '/api') {
            $routePath = '/';
        } else {
            $routePath = $uriPath;
        }

        $routePath = '/' . ltrim($routePath, '/');
        if ($routePath !== '/' && str_ends_with($routePath, '/')) {
            $routePath = rtrim($routePath, '/');
        }

        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $name = strtolower(str_replace('_', '-', substr($key, 5)));
                $headers[$name] = (string)$value;
            } elseif (in_array($key, ['CONTENT_TYPE', 'CONTENT_LENGTH'], true)) {
                $headers[strtolower(str_replace('_', '-', $key))] = (string)$value;
            }
        }

        $body = [];
        $contentType = strtolower($headers['content-type'] ?? '');
        if (str_contains($contentType, 'application/json')) {
            $raw = file_get_contents('php://input');
            if ($raw !== false && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (is_array($decoded)) {
                    $body = $decoded;
                }
            }
        } else {
            $body = $_POST;
        }

        return new self($method, $routePath, $_GET, $body, $_FILES, $headers);
    }

    public function header(string $name, ?string $default = null): ?string
    {
        return $this->headers[strtolower($name)] ?? $default;
    }

    public function queryParam(string $key, mixed $default = null): mixed
    {
        return $this->query[$key] ?? $default;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->body[$key] ?? $default;
    }

    public function userId(): ?int
    {
        $val = $this->attributes['user_id'] ?? ($_SESSION['user_id'] ?? null);
        return $val !== null ? (int)$val : null;
    }

    public function requireUserId(): int
    {
        $uid = $this->userId();
        if ($uid === null || $uid <= 0) {
            throw new UnauthorizedException();
        }
        return $uid;
    }

    public function hasPermission(string $permission): bool
    {
        $uid = $this->userId();
        if ($uid === null) {
            return false;
        }
        $info = $this->attributes['role_info'] ?? (new RoleDao())->getPermissionsForUser($uid);
        if (!$info['is_active']) {
            return false;
        }
        return $info['is_admin'] || in_array($permission, $info['permissions'], true);
    }

    public function setAttribute(string $key, mixed $value): void
    {
        $this->attributes[$key] = $value;
    }

    public function file(string $key): ?array
    {
        return isset($this->files[$key]) && is_array($this->files[$key]) ? $this->files[$key] : null;
    }
}
