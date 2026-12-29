<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

AuthMiddleware::requireMethod('POST');
$data = getRequestData();
$controller = new AuthController();
$result = $controller->login(
    (string)($data['email'] ?? ''),
    (string)($data['password'] ?? ''),
    !empty($data['remember_me'])
);
jsonResponse($result['success'], $result['message'], array_diff_key($result, ['success' => 1, 'message' => 1]), $result['success'] ? 200 : 401);
