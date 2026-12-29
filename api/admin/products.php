<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/ProductModel.php';
require_once dirname(__DIR__) . '/models/InventoryModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('products.manage');

$db = getDatabaseConnection();
$model = new ProductModel();
$inventoryModel = new InventoryModel($db);
$productUploadRoot = dirname(__DIR__) . '/uploads/products';

function saveVariantImages(PDO $db, int $productId, string $color, string $brandName, string $productName, string $uploadRoot): void
{
    if (!isset($_FILES['variant_images']) || !is_array($_FILES['variant_images']['name'])) {
        return;
    }
    $files = $_FILES['variant_images'];
    $count = count($files['name']);
    $allowed = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];

    $cleanBrand = preg_replace('/[^a-zA-Z0-9]/', '', $brandName) ?: 'Generic';
    $cleanProd = preg_replace('/[^a-zA-Z0-9]/', '', $productName) ?: 'Product';
    $cleanColor = preg_replace('/[^a-zA-Z0-9]/', '', $color) ?: 'Default';

    $targetDir = $uploadRoot . DIRECTORY_SEPARATOR . $cleanBrand;
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0755, true);
    }

    $thumbCheck = $db->prepare('SELECT 1 FROM product_color_images WHERE product_id = :pid AND color = :color AND is_thumbnail = TRUE LIMIT 1');
    $thumbCheck->execute(['pid' => $productId, 'color' => $color]);
    $hasThumb = (bool)$thumbCheck->fetchColumn();

    $ins = $db->prepare('
        INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail)
        VALUES (:pid, :color, :url, :is_thumb)
    ');

    for ($i = 0; $i < $count; $i++) {
        if ($files['error'][$i] !== UPLOAD_ERR_OK) {
            continue;
        }
        $tmp = $files['tmp_name'][$i];
        $ext = strtolower(pathinfo($files['name'][$i], PATHINFO_EXTENSION));
        if (!array_key_exists($ext, $allowed) || $files['size'][$i] > 5 * 1024 * 1024) {
            continue;
        }
        if (@getimagesize($tmp) === false) {
            continue;
        }
        $filename = $cleanProd . '_' . $cleanColor . '_' . $i . '_' . time() . '_' . random_int(100, 999) . '.' . $ext;
        if (move_uploaded_file($tmp, $targetDir . DIRECTORY_SEPARATOR . $filename)) {
            $isThumb = !$hasThumb;
            if ($isThumb) {
                $hasThumb = true;
            }
            $ins->bindValue('pid', $productId, PDO::PARAM_INT);
            $ins->bindValue('color', $color);
            $ins->bindValue('url', $cleanBrand . '/' . $filename);
            $ins->bindValue('is_thumb', $isThumb, PDO::PARAM_BOOL);
            $ins->execute();
        }
    }
}

function parseSpecifications(array $data): string
{
    $specs = [];
    if (isset($data['specifications']) && is_string($data['specifications'])) {
        $decoded = json_decode($data['specifications'], true);
        if (is_array($decoded)) {
            foreach ($decoded as $k => $v) {
                $key = trim((string)$k);
                $val = trim((string)$v);
                if ($key !== '' && $val !== '') {
                    $specs[$key] = $val;
                }
            }
        }
    } elseif (isset($data['specifications']) && is_array($data['specifications'])) {
        foreach ($data['specifications'] as $k => $v) {
            $key = trim((string)$k);
            $val = trim((string)$v);
            if ($key !== '' && $val !== '') {
                $specs[$key] = $val;
            }
        }
    } elseif (isset($data['spec_keys'], $data['spec_values']) && is_array($data['spec_keys'])) {
        foreach ($data['spec_keys'] as $i => $rawKey) {
            $key = trim((string)$rawKey);
            $val = trim((string)($data['spec_values'][$i] ?? ''));
            if ($key !== '' && $val !== '') {
                $specs[$key] = $val;
            }
        }
    }
    return json_encode($specs ?: new stdClass(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            $product = $model->findDetail((int)$_GET['id'], true);
            if (!$product) {
                jsonResponse(false, 'Product not found.', [], 404);
            }
            jsonResponse(true, 'Product loaded.', ['product' => $product]);
        }
        $products = $model->getAdminList([
            'search' => trim((string)($_GET['search'] ?? '')),
            'brand_id' => $_GET['brand_id'] ?? null,
            'category_id' => $_GET['category_id'] ?? null,
        ]);
        jsonResponse(true, 'Products loaded.', ['products' => $products]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'add') {
        $name = sanitizeText((string)($data['product_name'] ?? ''));
        $desc = sanitizeText((string)($data['description'] ?? ''));
        $brandId = !empty($data['brand_id']) ? (int)$data['brand_id'] : null;
        $categoryId = !empty($data['category_id']) ? (int)$data['category_id'] : null;
        $status = sanitizeText((string)($data['status'] ?? 'Active')) ?: 'Active';
        if ($name === '') {
            jsonResponse(false, 'Product name is required.', [], 400);
        }
        $specsJson = parseSpecifications($data);

        $db->beginTransaction();
        $stmt = $db->prepare('
            INSERT INTO products (product_name, description, brand_id, category_id, status, specifications)
            VALUES (:name, :desc, :bid, :cid, :status, :specs::jsonb)
            RETURNING product_id
        ');
        $stmt->execute([
            'name' => $name,
            'desc' => $desc,
            'bid' => $brandId,
            'cid' => $categoryId,
            'status' => $status,
            'specs' => $specsJson,
        ]);
        $productId = (int)$stmt->fetchColumn();

        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        if ($color !== '' && $price > 0) {
            $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
            if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
                $db->rollBack();
                jsonResponse(false, 'MRP cannot be lower than the selling price.', [], 400);
            }
            $stock = max(0, (int)($data['stock_quantity'] ?? 0));
            $threshold = max(0, (int)($data['low_stock_threshold'] ?? 5));
            $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

            $vStmt = $db->prepare('
                INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, sku, mrp, price, stock_quantity, low_stock_threshold)
                VALUES (:pid, :color, :storage, :ram, NULLIF(:sku, \'\'), :mrp, :price, :stock, :thresh)
                RETURNING variant_id
            ');
            $vStmt->execute([
                'pid' => $productId,
                'color' => $color,
                'storage' => (int)($data['storage_gb'] ?? 0),
                'ram' => (int)($data['ram_gb'] ?? 0),
                'sku' => $sku,
                'mrp' => ($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null,
                'price' => $price,
                'stock' => $stock,
                'thresh' => $threshold,
            ]);
            $vid = (int)$vStmt->fetchColumn();
            if ($sku === '') {
                $db->prepare('UPDATE product_variants SET sku = :sku WHERE variant_id = :vid')->execute([
                    'sku' => "SILO-{$productId}-{$vid}",
                    'vid' => $vid,
                ]);
            }
            $inventoryModel->recordMovement($vid, 'initial', $stock, 0, $stock, 'product_create', $productId, 'Initial variant stock', $actorId);
            $bStmt = $db->prepare('SELECT brand_name FROM brands WHERE brand_id = :id');
            $bStmt->execute(['id' => $brandId]);
            $brandName = (string)($bStmt->fetchColumn() ?: 'Generic');
            saveVariantImages($db, $productId, $color, $brandName, $name, $productUploadRoot);
        }

        $db->commit();
        jsonResponse(true, 'Product created successfully!', ['product_id' => $productId], 201);
    }

    if ($action === 'edit') {
        $productId = (int)($data['product_id'] ?? 0);
        $name = sanitizeText((string)($data['product_name'] ?? ''));
        if ($productId <= 0 || $name === '') {
            jsonResponse(false, 'Product ID and name are required.', [], 400);
        }
        $db->prepare('
            UPDATE products
            SET product_name = :name, description = :desc, brand_id = :bid,
                category_id = :cid, status = :status, specifications = :specs::jsonb
            WHERE product_id = :id
        ')->execute([
            'name' => $name,
            'desc' => sanitizeText((string)($data['description'] ?? '')),
            'bid' => !empty($data['brand_id']) ? (int)$data['brand_id'] : null,
            'cid' => !empty($data['category_id']) ? (int)$data['category_id'] : null,
            'status' => sanitizeText((string)($data['status'] ?? 'Active')) ?: 'Active',
            'specs' => parseSpecifications($data),
            'id' => $productId,
        ]);
        jsonResponse(true, 'Product updated successfully!');
    }

    if ($action === 'delete') {
        $productId = (int)($data['product_id'] ?? 0);
        if ($productId <= 0) {
            jsonResponse(false, 'Invalid product ID.', [], 400);
        }
        $db->beginTransaction();
        $imgStmt = $db->prepare('SELECT image_url FROM product_color_images WHERE product_id = :id');
        $imgStmt->execute(['id' => $productId]);
        foreach ($imgStmt->fetchAll(PDO::FETCH_COLUMN) as $url) {
            removeUploadedFile($productUploadRoot, $url);
        }
        $db->prepare('DELETE FROM products WHERE product_id = :id')->execute(['id' => $productId]);
        $db->commit();
        jsonResponse(true, 'Product deleted successfully.');
    }

    if ($action === 'add_variant') {
        $productId = (int)($data['product_id'] ?? 0);
        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
        if ($productId <= 0 || $color === '' || $price <= 0) {
            jsonResponse(false, 'Product ID, color, and positive price are required.', [], 400);
        }
        if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
            jsonResponse(false, 'MRP cannot be lower than the selling price.', [], 400);
        }
        $stock = max(0, (int)($data['stock_quantity'] ?? 0));
        $threshold = max(0, (int)($data['low_stock_threshold'] ?? 5));
        $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

        $db->beginTransaction();
        $vStmt = $db->prepare('
            INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, sku, mrp, price, stock_quantity, low_stock_threshold)
            VALUES (:pid, :color, :storage, :ram, NULLIF(:sku, \'\'), :mrp, :price, :stock, :thresh)
            RETURNING variant_id
        ');
        $vStmt->execute([
            'pid' => $productId,
            'color' => $color,
            'storage' => (int)($data['storage_gb'] ?? 0),
            'ram' => (int)($data['ram_gb'] ?? 0),
            'sku' => $sku,
            'mrp' => ($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null,
            'price' => $price,
            'stock' => $stock,
            'thresh' => $threshold,
        ]);
        $variantId = (int)$vStmt->fetchColumn();
        if ($sku === '') {
            $db->prepare('UPDATE product_variants SET sku = :sku WHERE variant_id = :vid')->execute([
                'sku' => "SILO-{$productId}-{$variantId}",
                'vid' => $variantId,
            ]);
        }
        $inventoryModel->recordMovement($variantId, 'initial', $stock, 0, $stock, 'variant_create', $variantId, 'Variant added', $actorId);

        $infoStmt = $db->prepare('SELECT p.product_name, b.brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.brand_id WHERE p.product_id = :id');
        $infoStmt->execute(['id' => $productId]);
        $info = $infoStmt->fetch();
        if ($info) {
            saveVariantImages($db, $productId, $color, (string)($info['brand_name'] ?? 'Generic'), (string)$info['product_name'], $productUploadRoot);
        }
        $db->commit();
        jsonResponse(true, 'Variant added successfully!', ['variant_id' => $variantId], 201);
    }

    if ($action === 'edit_variant') {
        $variantId = (int)($data['variant_id'] ?? 0);
        $productId = (int)($data['product_id'] ?? 0);
        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
        if ($variantId <= 0 || $productId <= 0 || $color === '' || $price <= 0) {
            jsonResponse(false, 'Variant ID, Product ID, color, and price are required.', [], 400);
        }
        if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
            jsonResponse(false, 'MRP cannot be lower than the selling price.', [], 400);
        }
        $newStock = max(0, (int)($data['stock_quantity'] ?? 0));
        $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

        $db->beginTransaction();
        $oldStmt = $db->prepare('SELECT color, stock_quantity, reserved_quantity, low_stock_threshold, sku, mrp FROM product_variants WHERE variant_id = :vid AND product_id = :pid FOR UPDATE');
        $oldStmt->execute(['vid' => $variantId, 'pid' => $productId]);
        $oldRow = $oldStmt->fetch();
        if (!$oldRow) {
            $db->rollBack();
            jsonResponse(false, 'Variant not found.', [], 404);
        }
        if ($newStock < (int)$oldRow['reserved_quantity']) {
            $db->rollBack();
            jsonResponse(false, "Cannot set stock below {$oldRow['reserved_quantity']} reserved unit(s).", [], 400);
        }
        $oldColor = $oldRow['color'];
        if ($oldColor && $oldColor !== $color) {
            $db->prepare('UPDATE product_color_images SET color = :newc WHERE product_id = :pid AND color = :oldc')->execute([
                'newc' => $color,
                'pid' => $productId,
                'oldc' => $oldColor,
            ]);
        }
        $nextThreshold = isset($data['low_stock_threshold']) && $data['low_stock_threshold'] !== ''
            ? max(0, (int)$data['low_stock_threshold'])
            : (int)$oldRow['low_stock_threshold'];
        $nextSku = $sku !== '' ? $sku : ($oldRow['sku'] ?: "SILO-{$productId}-{$variantId}");
        $nextMrp = array_key_exists('mrp', $data)
            ? (($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null)
            : $oldRow['mrp'];

        $db->prepare('
            UPDATE product_variants
            SET color = :color, storage_gb = :storage, ram_gb = :ram, sku = :sku, mrp = :mrp,
                price = :price, stock_quantity = :stock, low_stock_threshold = :thresh
            WHERE variant_id = :vid AND product_id = :pid
        ')->execute([
            'color' => $color,
            'storage' => (int)($data['storage_gb'] ?? 0),
            'ram' => (int)($data['ram_gb'] ?? 0),
            'sku' => $nextSku,
            'mrp' => $nextMrp,
            'price' => $price,
            'stock' => $newStock,
            'thresh' => $nextThreshold,
            'vid' => $variantId,
            'pid' => $productId,
        ]);

        $oldStock = (int)$oldRow['stock_quantity'];
        if ($newStock !== $oldStock) {
            $delta = $newStock - $oldStock;
            $inventoryModel->recordMovement(
                $variantId,
                $delta > 0 ? 'restock' : 'adjustment',
                $delta,
                $oldStock,
                $newStock,
                'variant_edit',
                $variantId,
                'Updated via product editor',
                $actorId
            );
        }
        $infoStmt = $db->prepare('SELECT p.product_name, b.brand_name FROM products p LEFT JOIN brands b ON p.brand_id = b.brand_id WHERE p.product_id = :id');
        $infoStmt->execute(['id' => $productId]);
        $info = $infoStmt->fetch();
        if ($info) {
            saveVariantImages($db, $productId, $color, (string)($info['brand_name'] ?? 'Generic'), (string)$info['product_name'], $productUploadRoot);
        }
        $db->commit();
        jsonResponse(true, 'Variant updated successfully!');
    }

    if ($action === 'delete_variant') {
        $variantId = (int)($data['variant_id'] ?? 0);
        $productId = (int)($data['product_id'] ?? 0);
        if ($variantId <= 0 || $productId <= 0) {
            jsonResponse(false, 'Invalid variant reference.', [], 400);
        }
        $db->beginTransaction();
        $cStmt = $db->prepare('SELECT color FROM product_variants WHERE variant_id = :vid AND product_id = :pid');
        $cStmt->execute(['vid' => $variantId, 'pid' => $productId]);
        $color = $cStmt->fetchColumn();

        $db->prepare('DELETE FROM product_variants WHERE variant_id = :vid AND product_id = :pid')->execute([
            'vid' => $variantId,
            'pid' => $productId,
        ]);

        if ($color) {
            $rem = $db->prepare('SELECT COUNT(*) FROM product_variants WHERE product_id = :pid AND color = :color');
            $rem->execute(['pid' => $productId, 'color' => $color]);
            if ((int)$rem->fetchColumn() === 0) {
                $imgs = $db->prepare('SELECT image_url FROM product_color_images WHERE product_id = :pid AND color = :color');
                $imgs->execute(['pid' => $productId, 'color' => $color]);
                foreach ($imgs->fetchAll(PDO::FETCH_COLUMN) as $url) {
                    removeUploadedFile($productUploadRoot, $url);
                }
                $db->prepare('DELETE FROM product_color_images WHERE product_id = :pid AND color = :color')->execute([
                    'pid' => $productId,
                    'color' => $color,
                ]);
            }
        }
        $db->commit();
        jsonResponse(true, 'Variant deleted successfully.');
    }

    if ($action === 'delete_image') {
        $imageId = (int)($data['image_id'] ?? 0);
        if ($imageId <= 0) {
            jsonResponse(false, 'Invalid image ID.', [], 400);
        }
        $stmt = $db->prepare('SELECT image_url, is_thumbnail, product_id, color FROM product_color_images WHERE image_id = :id');
        $stmt->execute(['id' => $imageId]);
        $img = $stmt->fetch();
        if (!$img) {
            jsonResponse(false, 'Image not found.', [], 404);
        }
        if ((bool)$img['is_thumbnail']) {
            jsonResponse(false, 'Set another thumbnail before deleting the active thumbnail.', [], 400);
        }
        removeUploadedFile($productUploadRoot, $img['image_url']);
        $db->prepare('DELETE FROM product_color_images WHERE image_id = :id')->execute(['id' => $imageId]);
        jsonResponse(true, 'Image deleted.');
    }

    if ($action === 'set_thumbnail') {
        $imageId = (int)($data['image_id'] ?? 0);
        if ($imageId <= 0) {
            jsonResponse(false, 'Invalid image ID.', [], 400);
        }
        $stmt = $db->prepare('SELECT product_id, color FROM product_color_images WHERE image_id = :id');
        $stmt->execute(['id' => $imageId]);
        $img = $stmt->fetch();
        if (!$img) {
            jsonResponse(false, 'Image not found.', [], 404);
        }
        $db->beginTransaction();
        $db->prepare('UPDATE product_color_images SET is_thumbnail = FALSE WHERE product_id = :pid AND color = :color')->execute([
            'pid' => (int)$img['product_id'],
            'color' => $img['color'],
        ]);
        $db->prepare('UPDATE product_color_images SET is_thumbnail = TRUE WHERE image_id = :id')->execute(['id' => $imageId]);
        $db->commit();
        jsonResponse(true, 'Thumbnail updated.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('Admin products error: ' . $e->getMessage());
    if ($e->getCode() === '23505') {
        jsonResponse(false, 'That SKU is already assigned to another variant.', [], 400);
    }
    jsonResponse(false, 'Database error while managing products.', [], 500);
}
