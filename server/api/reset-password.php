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

// Get post data
$selector = isset($_POST['selector']) ? sanitizeInput($_POST['selector']) : '';
$validator = isset($_POST['validator']) ? sanitizeInput($_POST['validator']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';
$confirmPassword = isset($_POST['confirm_password']) ? $_POST['confirm_password'] : '';

// Instantiate Controller & update password
$authController = new AuthController();
$result = $authController->resetPassword($selector, $validator, $password, $confirmPassword);

if ($result['success']) {
    jsonResponse(true, $result['message']);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
