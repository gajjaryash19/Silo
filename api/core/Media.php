<?php
declare(strict_types=1);

if (!function_exists('resolveBrandLogoUrl')) {
    function resolveBrandLogoUrl(?string $logo): ?string
    {
        if (!$logo) {
            return null;
        }
        if (str_starts_with($logo, 'http://') || str_starts_with($logo, 'https://') || str_starts_with($logo, '/')) {
            return $logo;
        }
        if (str_starts_with($logo, 'uploads/')) {
            return '/api/' . $logo;
        }
        $uploadPath = dirname(__DIR__) . '/uploads/brands/' . $logo;
        if (file_exists($uploadPath)) {
            return '/api/uploads/brands/' . $logo;
        }
        return '/media/logo/' . $logo;
    }
}

if (!function_exists('resolveProductImageUrl')) {
    function resolveProductImageUrl(?string $imageUrl): ?string
    {
        if (!$imageUrl) {
            return null;
        }
        if (str_starts_with($imageUrl, 'http://') || str_starts_with($imageUrl, 'https://') || str_starts_with($imageUrl, '/')) {
            return $imageUrl;
        }
        if (str_starts_with($imageUrl, 'uploads/')) {
            return '/api/' . $imageUrl;
        }
        return '/api/uploads/products/' . ltrim($imageUrl, '/');
    }
}

if (!function_exists('removeUploadedFile')) {
    function removeUploadedFile(string $baseDir, ?string $relativePath): void
    {
        if (!$relativePath) {
            return;
        }
        $clean = ltrim(str_replace(['..', '\\'], ['', '/'], $relativePath), '/');
        $fullPath = $baseDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean);
        $realBase = realpath($baseDir);
        $realTarget = realpath($fullPath);
        if ($realBase && $realTarget && str_starts_with($realTarget, $realBase) && is_file($realTarget)) {
            @unlink($realTarget);
        }
    }
}

if (!function_exists('appendSandboxLog')) {
    function appendSandboxLog(string $filename, string $content): void
    {
        $logDir = dirname(__DIR__) . '/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }
        file_put_contents($logDir . '/' . $filename, $content, FILE_APPEND);
    }
}

if (!function_exists('sendMockResetEmail')) {
    function sendMockResetEmail(string $email, string $resetLink): bool
    {
        $timestamp = date('Y-m-d H:i:s');
        $emailContent = "==================================================\n"
            . "Timestamp: {$timestamp}\n"
            . "To: {$email}\n"
            . "Subject: Password Reset Request - Silo\n"
            . "--------------------------------------------------\n"
            . "Hello,\n\n"
            . "We received a request to reset your password. You can reset it by clicking the link below:\n"
            . "{$resetLink}\n\n"
            . "This link will expire in 1 hour.\n\n"
            . "If you did not make this request, please ignore this email.\n"
            . "==================================================\n\n";
        appendSandboxLog('mail.log', $emailContent);
        return true;
    }
}

if (!function_exists('writeSandboxOtpLog')) {
    function writeSandboxOtpLog(string $channel, string $target, string $code): void
    {
        $line = sprintf(
            "[%s] [SANDBOX %s OTP] To: %s | Code: %s | Valid 10 minutes\n",
            date('Y-m-d H:i:s'),
            strtoupper($channel),
            $target,
            $code
        );
        appendSandboxLog('otp.log', $line);
    }
}
