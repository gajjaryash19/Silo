<?php
// Load environment variables if .env file exists
if (file_exists(__DIR__ . '/../.env')) {
    $env_lines = file(__DIR__ . '/../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($env_lines as $line) {
        $line = trim($line);
        if (empty($line) || strpos($line, '#') === 0) {
            continue;
        }
        $parts = explode('=', $line, 2);
        if (count($parts) === 2) {
            $key = trim($parts[0]);
            $val = trim($parts[1]);
            // Remove optional quotes
            if (preg_match('/^"([^"]*)"$/', $val, $matches) || preg_match('/^\'([^\']*)\'$/', $val, $matches)) {
                $val = $matches[1];
            }
            if (getenv($key) === false) {
                putenv("$key=$val");
            }
            $_ENV[$key] = $val;
        }
    }
}

// Database connection details
$servername = getenv('DB_SERVER') ?: ($_ENV['DB_SERVER'] ?? 'localhost');
$username = getenv('DB_USERNAME') ?: ($_ENV['DB_USERNAME'] ?? 'root');
$password = getenv('DB_PASSWORD') ?: ($_ENV['DB_PASSWORD'] ?? '');
$dbname = getenv('DB_NAME') ?: ($_ENV['DB_NAME'] ?? 'mobile_store');

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Secret key for generating password reset tokens
$env_secret = getenv('SECRET_KEY') ?: ($_ENV['SECRET_KEY'] ?? '');
if (!$env_secret) {
    // Generate one and save to .env
    $env_secret = bin2hex(random_bytes(32));
    file_put_contents(__DIR__ . '/../.env', "SECRET_KEY=" . $env_secret . "\n", FILE_APPEND);
}

define('SECRET_KEY', $env_secret);

// Site URL
$site_url = getenv('SITE_URL') ?: ($_ENV['SITE_URL'] ?? 'http://localhost/The-Mobile-Store/');
define('SITE_URL', $site_url);


// --- CSRF PROTECTION UTILITIES ---
if (session_status() == PHP_SESSION_NONE) {
    session_start();
}

if (!isset($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function get_csrf_token() {
    return $_SESSION['csrf_token'];
}

function validate_csrf_token($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

function verify_csrf_request() {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $token = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!validate_csrf_token($token)) {
            http_response_code(403);
            die("CSRF token validation failed.");
        }
    }
}