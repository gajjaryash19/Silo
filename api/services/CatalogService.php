<?php
declare(strict_types=1);

class CatalogService
{
    private const CATEGORY_ALIAS_MAP = [
        'phones' => 'smartphones',
        'smart phones' => 'smartphones',
        'smart-phones' => 'smartphones',
        'smartphones' => 'smartphones',
        'watches' => 'smartwatches',
        'smartwatches' => 'smartwatches',
        'tablets' => 'tablets',
        'laptops' => 'laptops',
        'accessories' => 'smart-tags-and-trackers',
        'smart tags' => 'smart-tags-and-trackers',
        'smart-tags' => 'smart-tags-and-trackers',
        'trackers' => 'smart-tags-and-trackers',
        'smart tags and trackers' => 'smart-tags-and-trackers',
        'audio' => 'earbuds-and-headphones',
        'audio & earbuds' => 'earbuds-and-headphones',
        'earbuds' => 'earbuds-and-headphones',
        'headphones' => 'earbuds-and-headphones',
        'earbuds and headphones' => 'earbuds-and-headphones',
    ];

    private ProductDao $products;
    private BrandDao $brands;
    private CategoryDao $categories;
    private ReviewDao $reviews;
    private CartDao $carts;
    private ActivityLogDao $logs;
    private string $brandUploadDir;

    public function __construct()
    {
        $this->products = new ProductDao();
        $this->brands = new BrandDao();
        $this->categories = new CategoryDao();
        $this->reviews = new ReviewDao();
        $this->carts = new CartDao();
        $this->logs = new ActivityLogDao();
        $this->brandUploadDir = dirname(__DIR__) . '/uploads/brands';
    }

    private function normalizeCategoryFilter(string $raw): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return ['category_slug' => null, 'category_raw' => null];
        }
        $lower = strtolower($trimmed);
        return [
            'category_slug' => self::CATEGORY_ALIAS_MAP[$lower] ?? slugify($trimmed),
            'category_raw' => $trimmed,
        ];
    }

    public function getHomePayload(?int $userId): array
    {
        $catFilter = $this->normalizeCategoryFilter('phones');
        return [
            'brands' => $this->brands->getAll(12),
            'featured_products' => $this->products->getCatalog(['limit' => 8, 'sort' => 'newest']),
            'showcase_phones' => $this->products->getCatalog(array_merge(['limit' => 6, 'sort' => 'newest'], $catFilter)),
            'reviews' => $this->reviews->getFeatured(3),
            'wishlist_ids' => $userId !== null ? $this->carts->getWishlistProductIds($userId) : [],
        ];
    }

    public function getBrands(): array
    {
        return $this->brands->getAll();
    }

    public function getBrandById(int $id): array
    {
        $brand = $this->brands->findById($id);
        if (!$brand) {
            throw new NotFoundException('Brand not found.');
        }
        return $brand;
    }

    public function createBrand(int $actorId, string $name, ?array $logoFile): array
    {
        $name = sanitizeText($name);
        if ($name === '') {
            throw new BadRequestException('Brand name is required.');
        }
        if ($this->brands->nameExists($name)) {
            throw new BadRequestException('A brand with this name already exists.');
        }
        $logo = $this->uploadBrandLogo($name, $logoFile);
        $slug = slugify($name);
        $id = $this->brands->create($name, $logo, $slug);
        $this->logs->log($actorId, 'brand.created', 'brand', $id, ['brand_name' => $name, 'slug' => $slug]);
        return ['brand_id' => $id, 'slug' => $slug];
    }

    public function updateBrand(int $actorId, int $id, string $name, ?array $logoFile): array
    {
        $name = sanitizeText($name);
        if ($id <= 0 || $name === '') {
            throw new BadRequestException('Brand ID and name are required.');
        }
        $existing = $this->brands->findById($id);
        if (!$existing) {
            throw new NotFoundException('Brand not found.');
        }
        if ($this->brands->nameExists($name, $id)) {
            throw new BadRequestException('Another brand with this name already exists.');
        }
        $logo = $this->uploadBrandLogo($name, $logoFile);
        $slug = slugify($name);
        if ($logo !== null) {
            removeUploadedFile($this->brandUploadDir, $existing['brand_logo_url']);
            $this->brands->update($id, $name, $logo, true, $slug);
        } else {
            $this->brands->update($id, $name, null, false, $slug);
        }
        $this->logs->log($actorId, 'brand.updated', 'brand', $id, ['brand_name' => $name, 'slug' => $slug]);
        return ['slug' => $slug];
    }

    public function deleteBrand(int $actorId, int $id): void
    {
        if ($id <= 0) {
            throw new BadRequestException('Invalid brand ID.');
        }
        $existing = $this->brands->findById($id);
        if ($existing) {
            removeUploadedFile($this->brandUploadDir, $existing['brand_logo_url']);
        }
        $this->brands->delete($id);
        $this->logs->log($actorId, 'brand.deleted', 'brand', $id);
    }

    private function uploadBrandLogo(string $brandName, ?array $file): ?string
    {
        if ($file === null || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            return null;
        }
        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw new BadRequestException('Logo upload failed.');
        }
        if ($file['size'] > 5 * 1024 * 1024) {
            throw new BadRequestException('Logo file exceeds 5MB limit.');
        }
        $ext = strtolower(pathinfo((string)$file['name'], PATHINFO_EXTENSION));
        $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'svg', 'gif', 'avif'];
        $allowedMime = [
            'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/x-png',
            'image/webp', 'image/svg+xml', 'image/svg', 'image/gif', 'image/avif',
        ];
        $mime = '';
        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo !== false) {
                $mime = strtolower((string)finfo_file($finfo, (string)$file['tmp_name']));
                finfo_close($finfo);
            }
        }
        if (!in_array($ext, $allowedExt, true) || ($mime !== '' && !in_array($mime, $allowedMime, true))) {
            throw new BadRequestException('Invalid image format. Allowed: JPG, PNG, WEBP, SVG, GIF, AVIF.');
        }
        if (!is_dir($this->brandUploadDir)) {
            mkdir($this->brandUploadDir, 0755, true);
        }
        $clean = preg_replace('/[^a-zA-Z0-9]/', '', $brandName) ?: 'brand';
        $filename = $clean . '_' . time() . '.' . $ext;
        if (!move_uploaded_file((string)$file['tmp_name'], $this->brandUploadDir . DIRECTORY_SEPARATOR . $filename)) {
            throw new RuntimeException('Failed to save brand logo.');
        }
        return $filename;
    }

    public function getCategories(): array
    {
        return $this->categories->getAll();
    }

    public function getCategoryById(int $id): array
    {
        $cat = $this->categories->findById($id);
        if (!$cat) {
            throw new NotFoundException('Category not found.');
        }
        return $cat;
    }

    public function createCategory(int $actorId, string $name, string $desc): array
    {
        $name = sanitizeText($name);
        $desc = sanitizeText($desc);
        if ($name === '') {
            throw new BadRequestException('Category name is required.');
        }
        if ($this->categories->nameExists($name)) {
            throw new BadRequestException('A category with this name already exists.');
        }
        $slug = slugify($name);
        $id = $this->categories->create($name, $desc, $slug);
        $this->logs->log($actorId, 'category.created', 'category', $id, ['category_name' => $name, 'slug' => $slug]);
        return ['category_id' => $id, 'slug' => $slug];
    }

    public function updateCategory(int $actorId, int $id, string $name, string $desc): array
    {
        $name = sanitizeText($name);
        $desc = sanitizeText($desc);
        if ($id <= 0 || $name === '') {
            throw new BadRequestException('Category ID and name are required.');
        }
        if ($this->categories->nameExists($name, $id)) {
            throw new BadRequestException('Another category with this name already exists.');
        }
        $slug = slugify($name);
        $this->categories->update($id, $name, $desc, $slug);
        $this->logs->log($actorId, 'category.updated', 'category', $id, ['category_name' => $name, 'slug' => $slug]);
        return ['slug' => $slug];
    }

    public function deleteCategory(int $actorId, int $id): void
    {
        if ($id <= 0) {
            throw new BadRequestException('Invalid category ID.');
        }
        $this->categories->delete($id);
        $this->logs->log($actorId, 'category.deleted', 'category', $id);
    }

    public function getProductDetail(int $productId, ?int $userId): array
    {
        if ($productId <= 0) {
            throw new BadRequestException('Invalid product ID.');
        }
        $product = $this->products->findDetail($productId, false);
        if (!$product) {
            throw new NotFoundException('Product not found.');
        }
        return [
            'product' => $product,
            'is_wishlisted' => $userId !== null ? $this->carts->isWishlisted($userId, $productId) : false,
        ];
    }

    public function getCatalog(array $query, ?int $userId): array
    {
        $catFilter = $this->normalizeCategoryFilter((string)($query['category'] ?? ''));
        $filters = array_merge([
            'search' => trim((string)($query['search'] ?? '')),
            'brand' => trim((string)($query['brand'] ?? '')),
            'sort' => trim((string)($query['sort'] ?? 'newest')),
            'min_price' => $query['min_price'] ?? null,
            'max_price' => $query['max_price'] ?? null,
        ], $catFilter);

        return [
            'products' => $this->products->getCatalog($filters),
            'brands' => $this->brands->getAll(),
            'categories' => $this->categories->getAll(),
            'wishlist_ids' => $userId !== null ? $this->carts->getWishlistProductIds($userId) : [],
        ];
    }

    public function getComparison(string $rawIds, ?int $userId): array
    {
        if (trim($rawIds) !== '') {
            $ids = explode(',', trim($rawIds));
        } elseif ($userId !== null) {
            $ids = $this->carts->getComparisonProductIds($userId);
        } else {
            $ids = [];
        }

        $cleanIds = array_slice(array_values(array_unique(array_filter(array_map('intval', $ids), fn($v) => $v > 0))), 0, 4);
        $products = [];
        $allSpecKeys = [];

        foreach ($cleanIds as $pid) {
            $detail = $this->products->findDetail($pid, false);
            if (!$detail) {
                continue;
            }
            $prices = array_column($detail['variants'], 'price');
            $mrps = array_filter(array_column($detail['variants'], 'mrp'), fn($m) => $m !== null);
            $totalStock = array_sum(array_column($detail['variants'], 'stock_quantity'));
            $thumb = $detail['images'][0]['image_src'] ?? null;
            $specs = is_array($detail['specifications']) ? $detail['specifications'] : [];
            foreach (array_keys($specs) as $k) {
                if (!in_array($k, $allSpecKeys, true)) {
                    $allSpecKeys[] = $k;
                }
            }
            $products[] = [
                'product_id' => $detail['product_id'],
                'product_name' => $detail['product_name'],
                'brand_name' => $detail['brand_name'],
                'category_name' => $detail['category_name'],
                'condition' => $detail['condition'] ?? 'New',
                'image_src' => $thumb,
                'min_price' => $prices ? min($prices) : 0,
                'max_price' => $prices ? max($prices) : 0,
                'min_mrp' => $mrps ? min($mrps) : null,
                'total_stock' => $totalStock,
                'avg_rating' => $detail['avg_rating'],
                'review_count' => $detail['review_count'],
                'variant_count' => count($detail['variants']),
                'colors' => array_values(array_unique(array_filter(array_column($detail['variants'], 'color')))),
                'specifications' => $specs,
            ];
        }
        sort($allSpecKeys);

        $catalog = $this->products->getCatalog(['sort' => 'name', 'limit' => 80]);
        return [
            'ids' => array_column($products, 'product_id'),
            'products' => $products,
            'spec_keys' => $allSpecKeys,
            'catalog' => array_map(fn($p) => [
                'product_id' => $p['product_id'],
                'product_name' => $p['product_name'],
                'brand_name' => $p['brand_name'],
                'category_name' => $p['category_name'],
                'starting_price' => $p['starting_price'],
                'image_src' => $p['image_src'],
            ], $catalog),
        ];
    }

    public function mutateComparison(int $userId, string $action, int $productId): string
    {
        if ($action === 'add') {
            if ($productId <= 0) {
                throw new BadRequestException('Valid product ID required.');
            }
            if (!$this->carts->isInComparison($userId, $productId) && $this->carts->countComparisons($userId) >= 4) {
                throw new BadRequestException('You can compare up to 4 products at a time.');
            }
            $this->carts->addComparison($userId, $productId);
            return 'Added to comparison.';
        }
        if ($action === 'remove') {
            if ($productId <= 0) {
                throw new BadRequestException('Valid product ID required.');
            }
            $this->carts->removeComparison($userId, $productId);
            return 'Removed from comparison.';
        }
        if ($action === 'clear') {
            $this->carts->clearComparisons($userId);
            return 'Comparison cleared.';
        }
        throw new BadRequestException('Invalid action.');
    }
}
