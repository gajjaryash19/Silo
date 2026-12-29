<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod('POST');
secureSessionStart();

if (!empty($_COOKIE['remember_me'])) {
    $parts = explode(':', $_COOKIE['remember_me'], 2);
    if (count($parts) === 2) {
        try {
            $db = getDatabaseConnection();
            $db->prepare('DELETE FROM user_tokens WHERE selector = :s')->execute(['s' => $parts[0]]);
        } catch (PDOException $e) {
            error_log('Logout token cleanup error: ' . $e->getMessage());
        }
    }
    setcookie('remember_me', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'],
        'domain' => $params['domain'],
        'secure' => $params['secure'],
        'httponly' => $params['httponly'],
        'samesite' => 'Lax',
    ]);
}
session_destroy();

jsonResponse(true, 'Signed out successfully.');
