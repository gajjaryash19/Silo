<?php
declare(strict_types=1);

$apiRoot = dirname(__DIR__);

require_once $apiRoot . '/config/database.php';
require_once $apiRoot . '/core/Domain.php';
require_once $apiRoot . '/core/Security.php';
require_once $apiRoot . '/core/Media.php';

spl_autoload_register(static function (string $class) use ($apiRoot): void {
    // Support bundled HttpExceptions.php for standard HTTP exception classes
    static $httpExceptions = [
        'BadRequestException',
        'UnauthorizedException',
        'ForbiddenException',
        'NotFoundException',
        'MethodNotAllowedException',
        'ConflictException',
        'TooManyRequestsException',
    ];
    if (in_array($class, $httpExceptions, true)) {
        require_once $apiRoot . '/errors/HttpExceptions.php';
        return;
    }

    $dirs = ['core', 'errors', 'middleware', 'controllers', 'services', 'dao'];
    foreach ($dirs as $dir) {
        $file = "{$apiRoot}/{$dir}/{$class}.php";
        if (is_file($file)) {
            require_once $file;
            return;
        }
    }
});
