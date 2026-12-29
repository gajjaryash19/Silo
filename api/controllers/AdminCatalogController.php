<?php
declare(strict_types=1);

class AdminCatalogController
{
    private CatalogService $catalog;
    private ProductAdminService $products;
    private InventoryService $inventory;

    public function __construct()
    {
        $this->catalog = new CatalogService();
        $this->products = new ProductAdminService();
        $this->inventory = new InventoryService();
    }

    // Brands
    public function getBrands(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'Brand retrieved.', ['brand' => $this->catalog->getBrandById((int)$request->query['id'])]);
        }
        return Response::json(true, 'Brands retrieved.', ['brands' => $this->catalog->getBrands()]);
    }

    public function postBrands(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = $request->method === 'DELETE' ? 'delete' : trim((string)$request->input('action', ''));

        if ($action === 'add') {
            $res = $this->catalog->createBrand($actorId, (string)$request->input('brand_name', ''), $request->file('brand_logo'));
            return Response::json(true, 'Brand created successfully!', $res, 201);
        }
        if ($action === 'edit') {
            $res = $this->catalog->updateBrand($actorId, (int)$request->input('brand_id', 0), (string)$request->input('brand_name', ''), $request->file('brand_logo'));
            return Response::json(true, 'Brand updated successfully!', $res);
        }
        if ($action === 'delete') {
            $id = (int)($request->input('brand_id') ?? $request->query['id'] ?? 0);
            $this->catalog->deleteBrand($actorId, $id);
            return Response::json(true, 'Brand deleted successfully.');
        }
        throw new BadRequestException('Invalid action.');
    }

    // Categories
    public function getCategories(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'Category retrieved.', ['category' => $this->catalog->getCategoryById((int)$request->query['id'])]);
        }
        return Response::json(true, 'Categories retrieved.', ['categories' => $this->catalog->getCategories()]);
    }

    public function postCategories(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = $request->method === 'DELETE' ? 'delete' : trim((string)$request->input('action', ''));

        if ($action === 'add') {
            $res = $this->catalog->createCategory($actorId, (string)$request->input('category_name', ''), (string)$request->input('description', ''));
            return Response::json(true, 'Category created successfully!', $res, 201);
        }
        if ($action === 'edit') {
            $res = $this->catalog->updateCategory($actorId, (int)$request->input('category_id', 0), (string)$request->input('category_name', ''), (string)$request->input('description', ''));
            return Response::json(true, 'Category updated successfully!', $res);
        }
        if ($action === 'delete') {
            $id = (int)($request->input('category_id') ?? $request->query['id'] ?? 0);
            $this->catalog->deleteCategory($actorId, $id);
            return Response::json(true, 'Category deleted successfully.');
        }
        throw new BadRequestException('Invalid action.');
    }

    // Products
    public function getProducts(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'Product loaded.', ['product' => $this->products->getDetail((int)$request->query['id'])]);
        }
        $products = $this->products->listProducts([
            'search' => trim((string)($request->query['search'] ?? '')),
            'brand_id' => $request->query['brand_id'] ?? null,
            'category_id' => $request->query['category_id'] ?? null,
        ]);
        return Response::json(true, 'Products loaded.', ['products' => $products]);
    }

    public function postProducts(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));
        $variantImages = $request->file('variant_images');

        return match ($action) {
            'add' => Response::json(true, 'Product created successfully!', ['product_id' => $this->products->createProduct($actorId, $request->body, $variantImages)], 201),
            'edit' => (function () use ($request): Response {
                $this->products->updateProduct($request->body);
                return Response::json(true, 'Product updated successfully!');
            })(),
            'delete' => (function () use ($request): Response {
                $this->products->deleteProduct((int)$request->input('product_id', 0));
                return Response::json(true, 'Product deleted successfully.');
            })(),
            'add_variant' => Response::json(true, 'Variant added successfully!', ['variant_id' => $this->products->addVariant($actorId, $request->body, $variantImages)], 201),
            'edit_variant' => (function () use ($actorId, $request, $variantImages): Response {
                $this->products->editVariant($actorId, $request->body, $variantImages);
                return Response::json(true, 'Variant updated successfully!');
            })(),
            'delete_variant' => (function () use ($request): Response {
                $this->products->deleteVariant((int)$request->input('variant_id', 0), (int)$request->input('product_id', 0));
                return Response::json(true, 'Variant deleted successfully.');
            })(),
            'delete_image' => (function () use ($request): Response {
                $this->products->deleteImage((int)$request->input('image_id', 0));
                return Response::json(true, 'Image deleted.');
            })(),
            'set_thumbnail' => (function () use ($request): Response {
                $this->products->setThumbnail((int)$request->input('image_id', 0));
                return Response::json(true, 'Thumbnail updated.');
            })(),
            default => throw new BadRequestException('Invalid action.'),
        };
    }

    // Inventory
    public function getInventory(Request $request): Response
    {
        $variantId = isset($request->query['variant_id']) ? (int)$request->query['variant_id'] : null;
        $payload = $this->inventory->getOverviewWithMovements([
            'search' => trim((string)($request->query['search'] ?? '')),
            'filter' => trim((string)($request->query['filter'] ?? 'all')),
        ], $variantId);
        return Response::json(true, 'Inventory loaded.', $payload);
    }

    public function postInventory(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'adjust') {
            $variant = $this->inventory->adjustStock($actorId, $request->body);
            return Response::json(true, 'Inventory updated successfully.', ['variant' => $variant]);
        }
        if ($action === 'release_expired') {
            $released = $this->inventory->releaseExpired($actorId);
            return Response::json(true, $released > 0 ? "Released {$released} expired reserved unit(s)." : 'No expired reservations found.', [
                'released_units' => $released,
            ]);
        }
        throw new BadRequestException('Invalid action.');
    }
}
