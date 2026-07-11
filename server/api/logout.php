<?php
require_once dirname(__DIR__) . '/helpers/utils.php';

secureSessionStart();

// Clear remember me cookie and database token
if (!empty($_COOKIE['remember_me'])) {
    $parts = explode(':', $_COOKIE['remember_me'], 2);
    if (count($parts) === 2) {
        $selector = $parts[0];
        try {
            require_once dirname(__DIR__) . '/config/database.php';
            $db = getDatabaseConnection();
            $stmt = $db->prepare("DELETE FROM user_tokens WHERE selector = :selector");
            $stmt->execute(['selector' => $selector]);
        } catch (PDOException $e) {
            error_log("Logout database cleanup error: " . $e->getMessage());
        }
    }
    setcookie('remember_me', '', time() - 3600, '/');
}

$_SESSION = [];

if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params["path"],
        $params["domain"],
        $params["secure"],
        $params["httponly"]
    );
}

session_destroy();

header("Location: ../../user/login.php");
exit;
