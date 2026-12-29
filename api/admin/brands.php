<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/BrandModel.php';

AuthMiddleware::requireMethod(['GET', 'POST', 'DELETE']);
$actorId = AuthMiddleware::requirePermission('brands.manage');

$model = new BrandModel();
$db = getDatabaseConnection();
$uploadDir = dirname(__DIR__) . '/uploads/brands';

function uploadBrandLogo(string $brandName, string $uploadDir): ?string
{
    if (!isset($_FILES['brand_logo']) || $_FILES['brand_logo']['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $file = $_FILES['brand_logo'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        jsonResponse(false, 'Logo upload failed.', [], 400);
    }
    if ($file['size'] > 5 * 1024 * 1024) {
        jsonResponse(false, 'Logo file exceeds 5MB limit.', [], 400);
    }
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'svg', 'gif', 'avif'];
    $allowedMime = [
        'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/x-png',
        'image/webp', 'image/svg+xml', 'image/svg', 'image/gif', 'image/avif',
    ];
    $mime = '';
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = strtolower((string)finfo_file($finfo, $file['tmp_name']));
        finfo_close($finfo);
    }
    if (!in_array($ext, $allowedExt, true) || ($mime !== '' && !in_array($mime, $allowedMime, true))) {
        jsonResponse(false, 'Invalid image format. Allowed: JPG, PNG, WEBP, SVG, GIF, AVIF.', [], 400);
    }
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    $clean = preg_replace('/[^a-zA-Z0-9]/', '', $brandName) ?: 'brand';
    $filename = $clean . '_' . time() . '.' . $ext;
    if (!move_uploaded_file($file['tmp_name'], $uploadDir . DIRECTORY_SEPARATOR . $filename)) {
        jsonResponse(false, 'Failed to save brand logo.', [], 500);
    }
    return $filename;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $brand = $model->findById((int)$_GET['id']);
            if (!$brand) {
                jsonResponse(false, 'Brand not found.', [], 404);
            }
            jsonResponse(true, 'Brand retrieved.', ['brand' => $brand]);
        }
        jsonResponse(true, 'Brands retrieved.', ['brands' => $model->getAll()]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = $_SERVER['REQUEST_METHOD'] === 'DELETE' ? 'delete' : trim((string)($data['action'] ?? ''));

    if ($action === 'add') {
        $name = sanitizeText((string)($data['brand_name'] ?? ''));
        if ($name === '') {
            jsonResponse(false, 'Brand name is required.', [], 400);
        }
        $check = $db->prepare('SELECT 1 FROM brands WHERE LOWER(brand_name) = LOWER(:name)');
        $check->execute(['name' => $name]);
        if ($check->fetchColumn()) {
            jsonResponse(false, 'A brand with this name already exists.', [], 400);
        }
        $logo = uploadBrandLogo($name, $uploadDir);
        $slug = slugify($name);
        $id = $model->create($name, $logo, $slug);
        logActivity($actorId, 'brand.created', 'brand', $id, ['brand_name' => $name, 'slug' => $slug]);
        jsonResponse(true, 'Brand created successfully!', ['brand_id' => $id, 'slug' => $slug], 201);
    }

    if ($action === 'edit') {
        $id = (int)($data['brand_id'] ?? 0);
        $name = sanitizeText((string)($data['brand_name'] ?? ''));
        if ($id <= 0 || $name === '') {
            jsonResponse(false, 'Brand ID and name are required.', [], 400);
        }
        $existing = $model->findById($id);
        if (!$existing) {
            jsonResponse(false, 'Brand not found.', [], 404);
        }
        $check = $db->prepare('SELECT 1 FROM brands WHERE LOWER(brand_name) = LOWER(:name) AND brand_id != :id');
        $check->execute(['name' => $name, 'id' => $id]);
        if ($check->fetchColumn()) {
            jsonResponse(false, 'Another brand with this name already exists.', [], 400);
        }
        $logo = uploadBrandLogo($name, $uploadDir);
        $slug = slugify($name);
        if ($logo !== null) {
            removeUploadedFile($uploadDir, $existing['brand_logo_url']);
            $model->update($id, $name, $logo, true, $slug);
        } else {
            $model->update($id, $name, null, false, $slug);
        }
        logActivity($actorId, 'brand.updated', 'brand', $id, ['brand_name' => $name, 'slug' => $slug]);
        jsonResponse(true, 'Brand updated successfully!', ['slug' => $slug]);
    }

    if ($action === 'delete') {
        $id = (int)($data['brand_id'] ?? $_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(false, 'Invalid brand ID.', [], 400);
        }
        $existing = $model->findById($id);
        if ($existing) {
            removeUploadedFile($uploadDir, $existing['brand_logo_url']);
        }
        $model->delete($id);
        logActivity($actorId, 'brand.deleted', 'brand', $id);
        jsonResponse(true, 'Brand deleted successfully.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin brands error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while managing brands.', [], 500);
}
