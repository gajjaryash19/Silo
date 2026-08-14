<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/controllers/AuthController.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
AuthMiddleware::checkCSRF();
AuthMiddleware::requireGuest(true);
$fullName = isset($_POST['fullname']) ? sanitizeInput($_POST['fullname']) : '';
$email = isset($_POST['email']) ? sanitizeInput($_POST['email']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';
$authController = new AuthController();
$result = $authController->register($fullName, $email, $password);
if ($result['success']) {
    $responseData = isset($result['redirect']) ? ['redirect' => $result['redirect']] : [];
    jsonResponse(true, $result['message'], $responseData);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
