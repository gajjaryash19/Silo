<?php
// Database connection details
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "mobile_store";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Secret key for generating password reset tokens
$env_secret = getenv('SECRET_KEY');
if (!$env_secret && file_exists(__DIR__ . '/../.env')) {
    $env_lines = file(__DIR__ . '/../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($env_lines as $line) {
        if (strpos(trim($line), 'SECRET_KEY=') === 0) {
            $env_secret = substr(trim($line), 11);
            break;
        }
    }
}

if (!$env_secret) {
    // Generate one and save to .env
    $env_secret = bin2hex(random_bytes(32));
    file_put_contents(__DIR__ . '/../.env', "SECRET_KEY=" . $env_secret . "\n", FILE_APPEND);
}

define('SECRET_KEY', $env_secret);

// Site URL
define('SITE_URL', 'http://localhost/The-Mobile-Store/');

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