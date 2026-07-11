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
$fullName = isset($_POST['fullname']) ? sanitizeInput($_POST['fullname']) : '';
$email = isset($_POST['email']) ? sanitizeInput($_POST['email']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';

// Instantiate Controller & register user
$authController = new AuthController();
$result = $authController->register($fullName, $email, $password);

if ($result['success']) {
    jsonResponse(true, $result['message']);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
