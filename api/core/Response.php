<?php
declare(strict_types=1);

class Response
{
    private int $statusCode;
    private array $headers;
    private string $body;
    private ?Closure $streamer;

    public function __construct(string $body = '', int $statusCode = 200, array $headers = [], ?Closure $streamer = null)
    {
        $this->body = $body;
        $this->statusCode = $statusCode;
        $this->headers = $headers;
        $this->streamer = $streamer;
    }

    public static function json(bool $success, string $message, array $data = [], int $statusCode = 200): self
    {
        $payload = array_merge(['success' => $success, 'message' => $message], $data);
        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}';
        return new self($json, $statusCode, [
            'Content-Type' => 'application/json; charset=utf-8',
        ]);
    }

    public static function xml(string $xml, int $statusCode = 200): self
    {
        return new self($xml, $statusCode, [
            'Content-Type' => 'application/xml; charset=utf-8',
        ]);
    }

    public static function csv(string $filename, array $headers, array $rows): self
    {
        $safeName = preg_replace('/[^A-Za-z0-9._-]/', '_', $filename) ?: 'export.csv';
        return new self('', 200, [
            'Content-Type' => 'text/csv; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="' . $safeName . '"',
            'Pragma' => 'no-cache',
        ], static function () use ($headers, $rows): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fputcsv($out, $headers);
            foreach ($rows as $row) {
                fputcsv($out, array_map('csvSafeCell', $row));
            }
            fclose($out);
        });
    }

    public function getStatusCode(): int
    {
        return $this->statusCode;
    }

    public function getBody(): string
    {
        return $this->body;
    }

    public function send(): void
    {
        if (!headers_sent()) {
            http_response_code($this->statusCode);
            foreach ($this->headers as $name => $value) {
                header("{$name}: {$value}");
            }
        }
        if ($this->streamer !== null) {
            ($this->streamer)();
            return;
        }
        echo $this->body;
    }
}
