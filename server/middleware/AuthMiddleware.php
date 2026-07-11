<?php
require_once dirname(__DIR__) . '/helpers/utils.php';

class AuthMiddleware {
    
    // Validate CSRF token for any state-changing requests
    public static function checkCSRF() {
        secureSessionStart();

        $token = null;

        // Try reading from POST parameters
        if (isset($_POST['csrf_token'])) {
            $token = $_POST['csrf_token'];
        } 
        // Try reading from custom headers (ideal for AJAX requests)
        elseif (isset($_SERVER['HTTP_X_CSRF_TOKEN'])) {
            $token = $_SERVER['HTTP_X_CSRF_TOKEN'];
        }

        if ($token === null || !validateCSRFToken($token)) {
            jsonResponse(false, 'Invalid or missing CSRF token. Request blocked.', [], 403);
        }
    }

    // Restrict access: user MUST be authenticated
    public static function requireAuth($isAjax = false) {
        secureSessionStart();

        if (!isset($_SESSION['user_id'])) {
            if ($isAjax) {
                jsonResponse(false, 'Authentication required. Please log in.', [], 401);
            } else {
                // Redirect user to login page
                $relativePrefix = self::getRelativePrefixToUserFolder();
                header("Location: " . $relativePrefix . "user/login.php");
                exit;
            }
        }
    }

    // Restrict access: user MUST be a guest (not authenticated)
    public static function requireGuest($isAjax = false) {
        secureSessionStart();

        if (isset($_SESSION['user_id'])) {
            if ($isAjax) {
                jsonResponse(false, 'Already authenticated.', [], 403);
            } else {
                // Redirect authenticated users to home page
                $relativePrefix = self::getRelativePrefixToUserFolder();
                header("Location: " . $relativePrefix . "index.php");
                exit;
            }
        }
    }

    // Helper to calculate navigation paths to root relative to current directory depth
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
