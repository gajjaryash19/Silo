<?php
declare(strict_types=1);

class AppException extends RuntimeException
{
    protected int $statusCode;
    protected array $extra;

    public function __construct(string $message, int $statusCode = 400, array $extra = [], ?Throwable $previous = null)
    {
        parent::__construct($message, $statusCode, $previous);
        $this->statusCode = $statusCode;
        $this->extra = $extra;
    }

    public function getStatusCode(): int
    {
        return $this->statusCode;
    }

    public function getExtra(): array
    {
        return $this->extra;
    }
}
