<?php
require_once dirname(__DIR__, 2) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__, 2) . '/controllers/AuthController.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}
AuthMiddleware::checkCSRF();
AuthMiddleware::requireGuest(true);
$email = isset($_POST['email']) ? sanitizeInput($_POST['email']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';
$rememberMe = isset($_POST['remember_me']) && ($_POST['remember_me'] === 'on' || $_POST['remember_me'] === 'true' || $_POST['remember_me'] == 1);
$authController = new AuthController();
$result = $authController->login($email, $password, $rememberMe);
if ($result['success']) {
    jsonResponse(true, $result['message'], ['redirect' => $result['redirect']]);
} else {
    jsonResponse(false, $result['message'], [], 400);
}
