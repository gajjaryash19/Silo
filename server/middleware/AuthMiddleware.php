<?php
require_once dirname(__DIR__) . '/helpers/utils.php';
class AuthMiddleware {
    public static function checkCSRF() {
        secureSessionStart();
        $token = null;
        if (isset($_POST['csrf_token'])) {
            $token = $_POST['csrf_token'];
        }
        elseif (isset($_SERVER['HTTP_X_CSRF_TOKEN'])) {
            $token = $_SERVER['HTTP_X_CSRF_TOKEN'];
        }
        if ($token === null || !validateCSRFToken($token)) {
            jsonResponse(false, 'Invalid or missing CSRF token. Request blocked.', [], 403);
        }
    }
    public static function requireAuth($isAjax = false) {
        secureSessionStart();
        if (!isset($_SESSION['user_id'])) {
            if ($isAjax) {
                jsonResponse(false, 'Authentication required. Please log in.', [], 401);
            } else {
                $relativePrefix = self::getRelativePrefixToUserFolder();
                header("Location: " . $relativePrefix . "user/login.php");
                exit;
            }
        }
    }
    public static function requireGuest($isAjax = false) {
        secureSessionStart();
        if (isset($_SESSION['user_id'])) {
            if ($isAjax) {
                jsonResponse(false, 'Already authenticated.', [], 403);
            } else {
                $relativePrefix = self::getRelativePrefixToUserFolder();
                header("Location: " . $relativePrefix . "index.php");
                exit;
            }
        }
    }
    public static function requireAdmin($isAjax = false) {
        self::requireAuth($isAjax);
        if (!isset($_SESSION['is_admin']) || (int)$_SESSION['is_admin'] !== 1) {
            if ($isAjax) {
                jsonResponse(false, 'Forbidden. Administrator privileges required.', [], 403);
            } else {
                $relativePrefix = self::getRelativePrefixToUserFolder();
                header("Location: " . $relativePrefix . "index.php");
                exit;
            }
        }
    }
    private static function getRelativePrefixToUserFolder() {
        $clientRoot = dirname(__DIR__, 2) . '/client';
        $currentScriptDir = dirname($_SERVER['SCRIPT_FILENAME']);
        $clientRoot = str_replace('\\', '/', realpath($clientRoot));
        $currentScriptDir = str_replace('\\', '/', realpath($currentScriptDir));
        $relativePrefix = '';
        if (strpos($currentScriptDir, $clientRoot) === 0) {
            $subPath = substr($currentScriptDir, strlen($clientRoot));
            $depth = substr_count(trim($subPath, '/'), '/');
            if (trim($subPath, '/') !== '') {
                $depth += 1;
            }
            $relativePrefix = str_repeat('../', $depth);
        }
        return $relativePrefix;
    }
}
