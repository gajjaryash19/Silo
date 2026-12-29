<?php
declare(strict_types=1);

if (!function_exists('loadEnv')) {
    function loadEnv(string $path): bool
    {
        if (!file_exists($path)) {
            return false;
        }
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return false;
        }
        $parsed = $GLOBALS['__TMS_ENV'] ?? [];
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                continue;
            }
            $parts = explode('=', $trimmed, 2);
            if (count($parts) === 2) {
                $key = trim($parts[0]);
                $val = trim($parts[1]);
                if ($val !== '' && $val[0] !== '"' && $val[0] !== "'") {
                    $val = trim(explode(' #', $val, 2)[0]);
                }
                $val = trim($val, "\"'");
                if (!array_key_exists($key, $parsed)) {
                    $parsed[$key] = $val;
                }
                // Populate per-request superglobals (avoid non-thread-safe putenv races on Windows Apache ZTS)
                if (!array_key_exists($key, $_SERVER) && !array_key_exists($key, $_ENV)) {
                    $_ENV[$key] = $val;
                    $_SERVER[$key] = $val;
                }
            }
        }
        $GLOBALS['__TMS_ENV'] = $parsed;
        return true;
    }
}

if (!function_exists('envValue')) {
    function envValue(string $key, ?string $default = null): ?string
    {
        $parsed = $GLOBALS['__TMS_ENV'] ?? [];
        if (array_key_exists($key, $parsed)) {
            return (string)$parsed[$key];
        }
        if (array_key_exists($key, $_ENV)) {
            return (string)$_ENV[$key];
        }
        if (array_key_exists($key, $_SERVER)) {
            return (string)$_SERVER[$key];
        }
        $val = getenv($key);
        return $val !== false ? (string)$val : $default;
    }
}

loadEnv(dirname(__DIR__, 2) . '/.env');

class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        if (self::$pdo === null) {
            $host = envValue('DB_HOST') ?: (envValue('DB_SERVER') ?: 'localhost');
            $port = envValue('DB_PORT') ?: '5432';
            $db   = envValue('DB_NAME') ?: 'mobile_store';
            $user = envValue('DB_USER') ?: (envValue('DB_USERNAME') ?: 'postgres');
            $pass = envValue('DB_PASSWORD', '') ?? '';

            $dsn = "pgsql:host={$host};port={$port};dbname={$db}";
            self::$pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        }
        return self::$pdo;
    }

    public static function hasConnection(): bool
    {
        return self::$pdo !== null;
    }

    public static function rollbackIfActive(): void
    {
        if (self::$pdo !== null && self::$pdo->inTransaction()) {
            self::$pdo->rollBack();
        }
    }
}

function getDatabaseConnection(): PDO
{
    return Database::connection();
}
