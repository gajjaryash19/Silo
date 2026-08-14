<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/controllers/AuthController.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
AuthMiddleware::checkCSRF();
AuthMiddleware::requireGuest(true);
$selector = isset($_POST['selector']) ? sanitizeInput($_POST['selector']) : '';
$validator = isset($_POST['validator']) ? sanitizeInput($_POST['validator']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';
$confirmPassword = isset($_POST['confirm_password']) ? $_POST['confirm_password'] : '';
$authController = new AuthController();
$result = $authController->resetPassword($selector, $validator, $password, $confirmPassword);
if ($result['success']) {
    jsonResponse(true, $result['message']);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
