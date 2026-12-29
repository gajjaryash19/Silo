<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

AuthMiddleware::requireMethod('POST');
$data = getRequestData();
$controller = new AuthController();
$result = $controller->resetPassword(
    (string)($data['selector'] ?? ''),
    (string)($data['validator'] ?? ''),
    (string)($data['new_password'] ?? ''),
    (string)($data['confirm_password'] ?? '')
);
jsonResponse($result['success'], $result['message'], [], $result['success'] ? 200 : 400);
