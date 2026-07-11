<?php
// Function to load env variables from project root
if (!function_exists('loadEnv')) {
    function loadEnv($path)
    {
        if (!file_exists($path)) {
            return false;
        }

        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            // Skip comments
            if (strpos(trim($line), '#') === 0) {
                continue;
            }

            // Split by the first '=' character
            $parts = explode('=', $line, 2);
            if (count($parts) === 2) {
                $key = trim($parts[0]);
                $val = trim($parts[1]);

                // Remove surrounding quotes if they exist
                $val = trim($val, '"\'');

                if (!array_key_exists($key, $_SERVER) && !array_key_exists($key, $_ENV)) {
                    putenv(sprintf('%s=%s', $key, $val));
                    $_ENV[$key] = $val;
                    $_SERVER[$key] = $val;
                }
            }
        }
        return true;
    }
}

// Load environment variables
loadEnv(dirname(__DIR__, 2) . '/.env');

// Function to return connection instance
function getDatabaseConnection()
{
    static $pdo = null;

    if ($pdo === null) {
        $host = getenv('DB_SERVER') ?: 'localhost';
        $db = getenv('DB_NAME') ?: 'mobile_store';
        $user = getenv('DB_USERNAME') ?: 'root';
        $pass = getenv('DB_PASSWORD') !== false ? getenv('DB_PASSWORD') : '';
        $charset = 'utf8mb4';

        $dsn = "mysql:host=$host;dbname=$db;charset=$charset";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        try {
            $pdo = new PDO($dsn, $user, $pass, $options);
        } catch (\PDOException $e) {
            // Write log or output secure message. Do not expose connection details in production
            error_log("Database connection failed: " . $e->getMessage());
            header('Content-Type: application/json', true, 500);
            echo json_encode(['success' => false, 'message' => 'Internal Server Database Error.']);
            exit;
        }
    }

    return $pdo;
}
