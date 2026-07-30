<?php

function sendJsonResponse(bool $success, string $message, array $data = [], int $statusCode = 200): void
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($statusCode);
    echo json_encode(array_merge([
        'success' => $success,
        'message' => $message
    ], $data), JSON_UNESCAPED_SLASHES);
    exit;
}

function sanitizeSegment(string $input): string
{
    $sanitized = trim($input);
    $sanitized = preg_replace('/[^a-zA-Z0-9_\-\s]/', '', $sanitized);
    $sanitized = preg_replace('/\s+/', ' ', $sanitized);
    return $sanitized;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method Not Allowed. Only POST requests are accepted.', [], 405);
}

$brand = $_POST['brand'] ?? '';
$model = $_POST['model'] ?? '';
$color = $_POST['color'] ?? '';

if (empty($brand) || empty($model) || empty($color)) {
    sendJsonResponse(false, 'Missing required metadata: brand, model, and color must be provided.', [], 400);
}

$cleanBrand = sanitizeSegment($brand);
$cleanModel = sanitizeSegment($model);
$cleanColor = sanitizeSegment($color);

if (empty($cleanBrand) || empty($cleanModel) || empty($cleanColor)) {
    sendJsonResponse(false, 'Invalid metadata values provided after sanitization.', [], 400);
}

if (!isset($_FILES['image']) || !is_array($_FILES['image'])) {
    sendJsonResponse(false, 'No image file was uploaded.', [], 400);
}

$fileError = $_FILES['image']['error'];

if ($fileError !== UPLOAD_ERR_OK) {
    $errorMessage = match ($fileError) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Uploaded file exceeds the maximum allowed file size.',
        UPLOAD_ERR_PARTIAL => 'The file was only partially uploaded.',
        UPLOAD_ERR_NO_FILE => 'No file was uploaded.',
        default => 'An error occurred during file upload.'
    };
    sendJsonResponse(false, $errorMessage, [], 400);
}

$maxSizeBytes = 5 * 1024 * 1024;
if ($_FILES['image']['size'] > $maxSizeBytes) {
    sendJsonResponse(false, 'File size exceeds maximum limit of 5MB.', [], 400);
}

$tmpPath = $_FILES['image']['tmp_name'];

if (!is_uploaded_file($tmpPath)) {
    sendJsonResponse(false, 'Security error: file is not a valid HTTP upload.', [], 400);
}

$allowedMimeTypes = [
    'image/png' => 'png',
    'image/jpeg' => 'jpg',
    'image/webp' => 'webp'
];

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $tmpPath);
finfo_close($finfo);

if (!array_key_exists($mimeType, $allowedMimeTypes)) {
    sendJsonResponse(false, 'Invalid file type. Only PNG, JPG, and WEBP images are allowed.', [], 400);
}

if (@getimagesize($tmpPath) === false) {
    sendJsonResponse(false, 'Uploaded file content is not a valid image.', [], 400);
}

$extension = $allowedMimeTypes[$mimeType];

$baseUploadDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';

if (!is_dir($baseUploadDir)) {
    if (!mkdir($baseUploadDir, 0755, true)) {
        sendJsonResponse(false, 'Failed to create base upload directory.', [], 500);
    }
}

$realBaseDir = realpath($baseUploadDir);

$targetDir = $baseUploadDir . DIRECTORY_SEPARATOR . $cleanBrand . DIRECTORY_SEPARATOR . $cleanModel . DIRECTORY_SEPARATOR . $cleanColor;

if (!is_dir($targetDir)) {
    if (!mkdir($targetDir, 0755, true)) {
        sendJsonResponse(false, 'Failed to create structured upload target directory.', [], 500);
    }
}

$realTargetDir = realpath($targetDir);

if ($realTargetDir === false || strpos($realTargetDir, $realBaseDir) !== 0) {
    sendJsonResponse(false, 'Directory traversal attempt detected.', [], 400);
}

$existingFiles = array_filter(scandir($realTargetDir), function ($file) use ($realTargetDir) {
    return is_file($realTargetDir . DIRECTORY_SEPARATOR . $file) && !str_starts_with($file, '.');
});

$sequenceNumber = count($existingFiles) + 1;
$fileName = $sequenceNumber . '.' . $extension;
$destinationPath = $realTargetDir . DIRECTORY_SEPARATOR . $fileName;

if (!move_uploaded_file($tmpPath, $destinationPath)) {
    sendJsonResponse(false, 'Failed to move uploaded file to destination.', [], 500);
}

$relativePath = 'uploads/' . $cleanBrand . '/' . $cleanModel . '/' . $cleanColor . '/' . $fileName;

sendJsonResponse(true, 'Image uploaded and structured successfully.', [
    'file' => [
        'name' => $fileName,
        'sequence' => $sequenceNumber,
        'path' => $relativePath,
        'full_path' => $destinationPath,
        'mime_type' => $mimeType,
        'size' => $_FILES['image']['size']
    ]
], 200);
