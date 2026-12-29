<?php
declare(strict_types=1);

require_once __DIR__ . '/core/bootstrap.php';

ErrorHandler::register();

$router = new Router();
require __DIR__ . '/routes.php';

$request = Request::fromGlobals();
$response = $router->dispatch($request);
$response->send();
