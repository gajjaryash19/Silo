<?php
declare(strict_types=1);

class ProductAdminService
{
    private ProductDao $products;
    private BrandDao $brands;
    private InventoryDao $inventory;
    private string $uploadRoot;

    public function __construct()
    {
        $this->products = new ProductDao();
        $this->brands = new BrandDao();
        $this->inventory = new InventoryDao();
        $this->uploadRoot = dirname(__DIR__) . '/uploads/products';
    }

    public function getDetail(int $productId): array
    {
        $product = $this->products->findDetail($productId, true);
        if (!$product) {
            throw new NotFoundException('Product not found.');
        }
        return $product;
    }

    public function listProducts(array $filters): array
    {
        return $this->products->getAdminList($filters);
    }

    public function createProduct(int $actorId, array $data, ?array $variantImages): int
    {
        $name = sanitizeText((string)($data['product_name'] ?? ''));
        $desc = sanitizeText((string)($data['description'] ?? ''));
        $brandId = !empty($data['brand_id']) ? (int)$data['brand_id'] : null;
        $categoryId = !empty($data['category_id']) ? (int)$data['category_id'] : null;
        $status = sanitizeText((string)($data['status'] ?? 'Active')) ?: 'Active';
        if ($name === '') {
            throw new BadRequestException('Product name is required.');
        }

        $specsJson = $this->parseSpecifications($data);
        $this->products->beginTransaction();
        $productId = $this->products->createProduct($name, $desc, $brandId, $categoryId, $status, $specsJson);

        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        if ($color !== '' && $price > 0) {
            $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
            if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
                $this->products->rollBack();
                throw new BadRequestException('MRP cannot be lower than the selling price.');
            }
            $stock = max(0, (int)($data['stock_quantity'] ?? 0));
            $threshold = max(0, (int)($data['low_stock_threshold'] ?? 5));
            $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

            $vid = $this->products->createVariant(
                $productId,
                $color,
                (int)($data['storage_gb'] ?? 0),
                (int)($data['ram_gb'] ?? 0),
                $sku,
                ($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null,
                $price,
                $stock,
                $threshold
            );
            if ($sku === '') {
                $this->products->setVariantSku($vid, "SILO-{$productId}-{$vid}");
            }
            $this->inventory->recordMovement($vid, 'initial', $stock, 0, $stock, 'product_create', $productId, 'Initial variant stock', $actorId);
            $brandName = $this->brands->getNameById($brandId);
            $this->saveVariantImages($productId, $color, $brandName, $name, $variantImages);
        }

        $this->products->commit();
        return $productId;
    }

    public function updateProduct(array $data): void
    {
        $productId = (int)($data['product_id'] ?? 0);
        $name = sanitizeText((string)($data['product_name'] ?? ''));
        if ($productId <= 0 || $name === '') {
            throw new BadRequestException('Product ID and name are required.');
        }
        $this->products->updateProduct(
            $productId,
            $name,
            sanitizeText((string)($data['description'] ?? '')),
            !empty($data['brand_id']) ? (int)$data['brand_id'] : null,
            !empty($data['category_id']) ? (int)$data['category_id'] : null,
            sanitizeText((string)($data['status'] ?? 'Active')) ?: 'Active',
            $this->parseSpecifications($data)
        );
    }

    public function deleteProduct(int $productId): void
    {
        if ($productId <= 0) {
            throw new BadRequestException('Invalid product ID.');
        }
        $this->products->beginTransaction();
        foreach ($this->products->getImageUrlsForProduct($productId) as $url) {
            removeUploadedFile($this->uploadRoot, (string)$url);
        }
        $this->products->deleteProduct($productId);
        $this->products->commit();
    }

    public function addVariant(int $actorId, array $data, ?array $variantImages): int
    {
        $productId = (int)($data['product_id'] ?? 0);
        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
        if ($productId <= 0 || $color === '' || $price <= 0) {
            throw new BadRequestException('Product ID, color, and positive price are required.');
        }
        if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
            throw new BadRequestException('MRP cannot be lower than the selling price.');
        }
        $stock = max(0, (int)($data['stock_quantity'] ?? 0));
        $threshold = max(0, (int)($data['low_stock_threshold'] ?? 5));
        $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

        $this->products->beginTransaction();
        $variantId = $this->products->createVariant(
            $productId,
            $color,
            (int)($data['storage_gb'] ?? 0),
            (int)($data['ram_gb'] ?? 0),
            $sku,
            ($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null,
            $price,
            $stock,
            $threshold
        );
        if ($sku === '') {
            $this->products->setVariantSku($variantId, "SILO-{$productId}-{$variantId}");
        }
        $this->inventory->recordMovement($variantId, 'initial', $stock, 0, $stock, 'variant_create', $variantId, 'Variant added', $actorId);
        $info = $this->products->getProductWithBrandName($productId);
        if ($info) {
            $this->saveVariantImages($productId, $color, (string)($info['brand_name'] ?? 'Generic'), (string)$info['product_name'], $variantImages);
        }
        $this->products->commit();
        return $variantId;
    }

    public function editVariant(int $actorId, array $data, ?array $variantImages): void
    {
        $variantId = (int)($data['variant_id'] ?? 0);
        $productId = (int)($data['product_id'] ?? 0);
        $color = sanitizeText((string)($data['color'] ?? ''));
        $price = (float)($data['price'] ?? 0);
        $mrpRaw = isset($data['mrp']) && $data['mrp'] !== '' ? (float)$data['mrp'] : null;
        if ($variantId <= 0 || $productId <= 0 || $color === '' || $price <= 0) {
            throw new BadRequestException('Variant ID, Product ID, color, and price are required.');
        }
        if ($mrpRaw !== null && $mrpRaw > 0 && $mrpRaw < $price) {
            throw new BadRequestException('MRP cannot be lower than the selling price.');
        }
        $newStock = max(0, (int)($data['stock_quantity'] ?? 0));
        $sku = strtoupper(sanitizeText((string)($data['sku'] ?? '')));

        $this->products->beginTransaction();
        $oldRow = $this->products->findVariantForUpdate($variantId, $productId);
        if (!$oldRow) {
            $this->products->rollBack();
            throw new NotFoundException('Variant not found.');
        }
        if ($newStock < (int)$oldRow['reserved_quantity']) {
            $this->products->rollBack();
            throw new BadRequestException("Cannot set stock below {$oldRow['reserved_quantity']} reserved unit(s).");
        }
        if (!empty($oldRow['color']) && $oldRow['color'] !== $color) {
            $this->products->renameImageColors($productId, (string)$oldRow['color'], $color);
        }
        $nextThreshold = isset($data['low_stock_threshold']) && $data['low_stock_threshold'] !== ''
            ? max(0, (int)$data['low_stock_threshold'])
            : (int)$oldRow['low_stock_threshold'];
        $nextSku = $sku !== '' ? $sku : ($oldRow['sku'] ?: "SILO-{$productId}-{$variantId}");
        $nextMrp = array_key_exists('mrp', $data)
            ? (($mrpRaw !== null && $mrpRaw > 0) ? $mrpRaw : null)
            : ($oldRow['mrp'] !== null ? (float)$oldRow['mrp'] : null);

        $this->products->updateVariant(
            $variantId,
            $productId,
            $color,
            (int)($data['storage_gb'] ?? 0),
            (int)($data['ram_gb'] ?? 0),
            $nextSku,
            $nextMrp,
            $price,
            $newStock,
            $nextThreshold
        );

        $oldStock = (int)$oldRow['stock_quantity'];
        if ($newStock !== $oldStock) {
            $delta = $newStock - $oldStock;
            $this->inventory->recordMovement($variantId, $delta > 0 ? 'restock' : 'adjustment', $delta, $oldStock, $newStock, 'variant_edit', $variantId, 'Updated via product editor', $actorId);
        }

        $info = $this->products->getProductWithBrandName($productId);
        if ($info) {
            $this->saveVariantImages($productId, $color, (string)($info['brand_name'] ?? 'Generic'), (string)$info['product_name'], $variantImages);
        }
        $this->products->commit();
    }

    public function deleteVariant(int $variantId, int $productId): void
    {
        if ($variantId <= 0 || $productId <= 0) {
            throw new BadRequestException('Invalid variant reference.');
        }
        $this->products->beginTransaction();
        $color = $this->products->findVariantColor($variantId, $productId);
        $this->products->deleteVariant($variantId, $productId);
        if ($color && $this->products->countVariantsByColor($productId, $color) === 0) {
            foreach ($this->products->getImageUrlsForProduct($productId, $color) as $url) {
                removeUploadedFile($this->uploadRoot, (string)$url);
            }
            $this->products->deleteImagesByColor($productId, $color);
        }
        $this->products->commit();
    }

    public function deleteImage(int $imageId): void
    {
        if ($imageId <= 0) {
            throw new BadRequestException('Invalid image ID.');
        }
        $img = $this->products->findImageById($imageId);
        if (!$img) {
            throw new NotFoundException('Image not found.');
        }
        if ((bool)$img['is_thumbnail']) {
            throw new BadRequestException('Set another thumbnail before deleting the active thumbnail.');
        }
        removeUploadedFile($this->uploadRoot, (string)$img['image_url']);
        $this->products->deleteImageById($imageId);
    }

    public function setThumbnail(int $imageId): void
    {
        if ($imageId <= 0) {
            throw new BadRequestException('Invalid image ID.');
        }
        $img = $this->products->findImageById($imageId);
        if (!$img) {
            throw new NotFoundException('Image not found.');
        }
        $this->products->beginTransaction();
        $this->products->setThumbnail($imageId, (int)$img['product_id'], (string)$img['color']);
        $this->products->commit();
    }

    private function parseSpecifications(array $data): string
    {
        $specs = [];
        if (isset($data['specifications']) && is_string($data['specifications'])) {
            $decoded = json_decode($data['specifications'], true);
            if (is_array($decoded)) {
                foreach ($decoded as $k => $v) {
                    $key = trim((string)$k);
                    $val = trim((string)$v);
                    if ($key !== '' && $val !== '') $specs[$key] = $val;
                }
            }
        } elseif (isset($data['specifications']) && is_array($data['specifications'])) {
            foreach ($data['specifications'] as $k => $v) {
                $key = trim((string)$k);
                $val = trim((string)$v);
                if ($key !== '' && $val !== '') $specs[$key] = $val;
            }
        } elseif (isset($data['spec_keys'], $data['spec_values']) && is_array($data['spec_keys'])) {
            foreach ($data['spec_keys'] as $i => $rawKey) {
                $key = trim((string)$rawKey);
                $val = trim((string)($data['spec_values'][$i] ?? ''));
                if ($key !== '' && $val !== '') $specs[$key] = $val;
            }
        }
        return json_encode($specs ?: new stdClass(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}';
    }

    private function saveVariantImages(int $productId, string $color, string $brandName, string $productName, ?array $files): void
    {
        if ($files === null || !isset($files['name']) || !is_array($files['name'])) {
            return;
        }
        $allowed = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
        $cleanBrand = preg_replace('/[^a-zA-Z0-9]/', '', $brandName) ?: 'Generic';
        $cleanProd = preg_replace('/[^a-zA-Z0-9]/', '', $productName) ?: 'Product';
        $cleanColor = preg_replace('/[^a-zA-Z0-9]/', '', $color) ?: 'Default';

        $targetDir = $this->uploadRoot . DIRECTORY_SEPARATOR . $cleanBrand;
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $hasThumb = $this->products->hasColorThumbnail($productId, $color);
        $count = count($files['name']);
        for ($i = 0; $i < $count; $i++) {
            if (($files['error'][$i] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
                continue;
            }
            $tmp = (string)$files['tmp_name'][$i];
            $ext = strtolower(pathinfo((string)$files['name'][$i], PATHINFO_EXTENSION));
            if (!array_key_exists($ext, $allowed) || (int)$files['size'][$i] > 5 * 1024 * 1024) {
                continue;
            }
            if (@getimagesize($tmp) === false) {
                continue;
            }
            $filename = "{$cleanProd}_{$cleanColor}_{$i}_" . time() . '_' . random_int(100, 999) . ".{$ext}";
            if (move_uploaded_file($tmp, $targetDir . DIRECTORY_SEPARATOR . $filename)) {
                $isThumb = !$hasThumb;
                $hasThumb = true;
                $this->products->insertColorImage($productId, $color, "{$cleanBrand}/{$filename}", $isThumb);
            }
        }
    }
}
