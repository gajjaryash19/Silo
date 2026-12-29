<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

AuthMiddleware::requireMethod('GET');
$controller = new AuthController();
$payload = $controller->me();
jsonResponse(true, 'Session state fetched.', $payload);
