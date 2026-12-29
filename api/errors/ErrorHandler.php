<?php
declare(strict_types=1);

class ErrorHandler
{
    private static bool $registered = false;

    public static function register(): void
    {
        if (self::$registered) {
            return;
        }
        self::$registered = true;

        ini_set('display_errors', '0');
        error_reporting(E_ALL);

        set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
            if (!(error_reporting() & $severity)) {
                return false;
            }
            throw new ErrorException($message, 0, $severity, $file, $line);
        });

        set_exception_handler(static function (Throwable $e): void {
            self::handle($e);
        });

        register_shutdown_function(static function (): void {
            $error = error_get_last();
            if ($error !== null && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
                self::handle(new ErrorException($error['message'], 0, $error['type'], $error['file'], $error['line']));
            }
        });
    }

    public static function handle(Throwable $e): void
    {
        Database::rollbackIfActive();

        if ($e instanceof AppException) {
            Response::json(false, $e->getMessage(), $e->getExtra(), $e->getStatusCode())->send();
            return;
        }

        if ($e instanceof InvalidArgumentException) {
            Response::json(false, $e->getMessage(), [], 400)->send();
            return;
        }

        self::log($e);

        if ($e instanceof PDOException) {
            $sqlState = (string)$e->getCode();
            if ($sqlState === '23505') {
                Response::json(false, 'A record with the same unique value already exists.', [], 400)->send();
                return;
            }
            if ($sqlState === '23503') {
                Response::json(false, 'Operation blocked because a referenced record is missing or in use.', [], 400)->send();
                return;
            }
            Response::json(false, 'A database error occurred. Please try again later.', [], 500)->send();
            return;
        }

        $isDev = envValue('APP_ENV', 'production') === 'development';
        $extra = $isDev ? ['debug' => $e->getMessage()] : [];
        Response::json(false, 'Internal server error.', $extra, 500)->send();
    }

    public static function log(Throwable $e): void
    {
        $logDir = dirname(__DIR__) . '/logs';
        if (!is_dir($logDir)) {
            @mkdir($logDir, 0755, true);
        }
        $line = sprintf(
            "[%s] [%s] %s in %s:%d | URI=%s\n%s\n\n",
            date('Y-m-d H:i:s'),
            $e::class,
            $e->getMessage(),
            $e->getFile(),
            $e->getLine(),
            $_SERVER['REQUEST_URI'] ?? 'CLI',
            $e->getTraceAsString()
        );
        @file_put_contents($logDir . '/error.log', $line, FILE_APPEND);
    }
}
