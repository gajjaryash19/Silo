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

if (!function_exists('sendMockResetEmail')) {
    function sendMockResetEmail(string $email, string $resetLink): bool
    {
        $logDir = dirname(__DIR__) . '/logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }
        $logFile = $logDir . '/mail.log';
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
        file_put_contents($logFile, $emailContent, FILE_APPEND);
        return true;
    }
}
