<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

// Ensure it's a POST request
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

// Check CSRF token
AuthMiddleware::checkCSRF();

// Require user to be a guest
AuthMiddleware::requireGuest(true);

// Get email input
$email = isset($_POST['email']) ? sanitizeInput($_POST['email']) : '';

// Instantiate Controller & issue reset
$authController = new AuthController();
$result = $authController->forgotPassword($email);

if ($result['success']) {
    // Pass debug_link if running locally for quick sandbox access
    $responseData = isset($result['data']) ? $result['data'] : [];
    jsonResponse(true, $result['message'], $responseData);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
