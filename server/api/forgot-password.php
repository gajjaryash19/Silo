<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Method Not Allowed.', [], 405);
}

AuthMiddleware::checkCSRF();

AuthMiddleware::requireGuest(true);

$email = isset($_POST['email']) ? sanitizeInput($_POST['email']) : '';

$authController = new AuthController();
$result = $authController->forgotPassword($email);

if ($result['success']) {
    
    $responseData = isset($result['data']) ? $result['data'] : [];
    jsonResponse(true, $result['message'], $responseData);
} else {
    jsonResponse(false, $result['message'], [], 400);
}