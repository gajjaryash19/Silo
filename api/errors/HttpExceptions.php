<?php
declare(strict_types=1);

class BadRequestException extends AppException
{
    public function __construct(string $message = 'Bad request.', array $extra = [])
    {
        parent::__construct($message, 400, $extra);
    }
}

class UnauthorizedException extends AppException
{
    public function __construct(string $message = 'Authentication required. Please sign in.', array $extra = ['login_required' => true])
    {
        parent::__construct($message, 401, $extra);
    }
}

class ForbiddenException extends AppException
{
    public function __construct(string $message = 'Forbidden.', array $extra = [])
    {
        parent::__construct($message, 403, $extra);
    }
}

class NotFoundException extends AppException
{
    public function __construct(string $message = 'Resource not found.', array $extra = [])
    {
        parent::__construct($message, 404, $extra);
    }
}

class MethodNotAllowedException extends AppException
{
    public function __construct(string $message = 'Method Not Allowed.', array $extra = [])
    {
        parent::__construct($message, 405, $extra);
    }
}

class ConflictException extends AppException
{
    public function __construct(string $message = 'Conflict with existing resource.', array $extra = [])
    {
        parent::__construct($message, 409, $extra);
    }
}

class TooManyRequestsException extends AppException
{
    public function __construct(string $message = 'Too many requests. Please try again later.', array $extra = [])
    {
        parent::__construct($message, 429, $extra);
    }
}
