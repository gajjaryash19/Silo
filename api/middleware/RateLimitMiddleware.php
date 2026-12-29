<?php
declare(strict_types=1);

class RateLimitMiddleware implements MiddlewareInterface
{
    private string $bucket;
    private int $maxHits;
    private int $windowSeconds;
    private string $message;

    public function __construct(string $bucket, int $maxHits, int $windowSeconds, string $message = 'Too many requests. Please wait before trying again.')
    {
        $this->bucket = $bucket;
        $this->maxHits = $maxHits;
        $this->windowSeconds = $windowSeconds;
        $this->message = $message;
    }

    public function handle(Request $request, Closure $next): Response
    {
        secureSessionStart();
        $now = time();
        $sessionKey = "rate_limit_{$this->bucket}";
        $hits = $_SESSION[$sessionKey] ?? [];
        $hits = array_values(array_filter($hits, fn($t) => ($now - (int)$t) < $this->windowSeconds));

        if (count($hits) >= $this->maxHits) {
            throw new TooManyRequestsException($this->message);
        }

        $hits[] = $now;
        $_SESSION[$sessionKey] = $hits;
        return $next($request);
    }
}
