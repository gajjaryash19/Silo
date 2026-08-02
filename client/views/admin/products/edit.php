<?php
$pageTitle = "Edit Product";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$productId = isset($_GET['id']) ? (int) $_GET['id'] : 0;
if ($productId <= 0) {
    header("Location: index.php");
    exit;
}
try {
    $prodStmt = $db->prepare("SELECT * FROM products WHERE product_id = :product_id");
    $prodStmt->execute(['product_id' => $productId]);
    $product = $prodStmt->fetch();
    if (!$product) {
        header("Location: index.php");
        exit;
    }
    $brands = $db->query("SELECT brand_id, brand_name FROM brands ORDER BY brand_name ASC")->fetchAll();
    $categories = $db->query("SELECT category_id, category_name FROM categories ORDER BY category_name ASC")->fetchAll();
    $varStmt = $db->prepare("SELECT * FROM product_variants WHERE product_id = :product_id ORDER BY color ASC, storage_gb ASC");
    $varStmt->execute(['product_id' => $productId]);
    $variants = $varStmt->fetchAll();
    $specs = json_decode($product['specifications'], true) ?: [];
} catch (PDOException $e) {
    error_log("Failed to load edit product DB data: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Edit Product</h1>
        <p class="admin-page-desc">Update details, specifications, and manage color variants for <strong><?php echo sanitizeInput($product['product_name']); ?></strong>.</p>
    </div>
    <a href="index.php" class="admin-btn admin-btn-secondary">
        <span class="material-symbols-rounded">arrow_back</span>
        Back to Products
    </a>
</div>
<div class="details-layout" style="grid-template-columns: 2fr 1fr;">
    <div class="admin-card">
        <div id="alert-container"></div>
        <form action="<?php echo $projectRoot; ?>server/api/admin/products.php" method="POST" class="crud-form" data-redirect="index.php">
            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
            <input type="hidden" name="action" value="edit">
            <input type="hidden" name="product_id" value="<?php echo $product['product_id']; ?>">
            <h3 class="admin-card-title">
                <span class="material-symbols-rounded">info</span>
                Product Information
            </h3>
            <div class="admin-form-group">
                <label for="product_name" class="admin-label">Product Name <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">smartphone</span>
                    <input type="text" id="product_name" name="product_name" class="admin-search-input" value="<?php echo sanitizeInput($product['product_name']); ?>" style="max-width: none;" required>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;" class="admin-grid-responsive">
                <div class="admin-form-group">
                    <label for="brand_id" class="admin-label">Brand <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">copyright</span>
                        <select id="brand_id" name="brand_id" class="admin-search-input" style="max-width: none; background-color: #fff;" required>
                            <option value="">Select Brand</option>
                            <?php foreach ($brands as $b): ?>
                                <option value="<?php echo $b['brand_id']; ?>" <?php echo $product['brand_id'] == $b['brand_id'] ? 'selected' : ''; ?>>
                                    <?php echo sanitizeInput($b['brand_name']); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>
                <div class="admin-form-group">
                    <label for="category_id" class="admin-label">Category <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">category</span>
                        <select id="category_id" name="category_id" class="admin-search-input" style="max-width: none; background-color: #fff;" required>
                            <option value="">Select Category</option>
                            <?php foreach ($categories as $c): ?>
                                <option value="<?php echo $c['category_id']; ?>" <?php echo $product['category_id'] == $c['category_id'] ? 'selected' : ''; ?>>
                                    <?php echo sanitizeInput($c['category_name']); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;" class="admin-grid-responsive">
                <div class="admin-form-group">
                    <label for="status" class="admin-label">Status Tag (Optional)</label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">tag</span>
                        <select id="status" name="status" class="admin-search-input" style="max-width: none; background-color: #fff;">
                            <option value="" <?php echo empty($product['status']) ? 'selected' : ''; ?>>Standard Active</option>
                            <option value="New" <?php echo strtolower($product['status']) === 'new' ? 'selected' : ''; ?>>New</option>
                            <option value="Hot" <?php echo strtolower($product['status']) === 'hot' ? 'selected' : ''; ?>>Hot</option>
                            <option value="Trending" <?php echo strtolower($product['status']) === 'trending' ? 'selected' : ''; ?>>Trending</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="admin-form-group">
                <label for="description" class="admin-label">Product Description</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">notes</span>
                    <textarea id="description" name="description" class="admin-search-input" style="max-width: none; min-height: 110px; padding: 0.75rem 1rem 0.75rem 2.85rem; resize: vertical; border-radius: 12px;"><?php echo sanitizeInput($product['description']); ?></textarea>
                </div>
            </div>
            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
                <h3 class="admin-card-title" style="border: none; margin: 0; padding: 0;">
                    <span class="material-symbols-rounded">tune</span>
                    Product Specifications
                </h3>
                <button type="button" class="admin-btn admin-btn-secondary" id="add-spec-btn" style="padding: 0.4rem 1rem; font-size: 0.85rem;">
                    <span class="material-symbols-rounded">add</span> Add Specification
                </button>
            </div>
            <div id="specs-container" style="margin-bottom: 2rem;">
                <?php if (!empty($specs)): ?>
                    <?php foreach ($specs as $key => $val): ?>
                        <div class="spec-row" style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem; width: 100%;">
                            <div class="admin-input-wrapper" style="flex: 1;">
                                <span class="material-symbols-rounded admin-input-icon"><?php echo getSpecIcon($key); ?></span>
                                <input type="text" name="spec_keys[]" class="admin-search-input" value="<?php echo sanitizeInput($key); ?>" placeholder="Key" style="max-width: none;" required>
                            </div>
                            <div class="admin-input-wrapper" style="flex: 1;">
                                <span class="material-symbols-rounded admin-input-icon">label</span>
                                <input type="text" name="spec_values[]" class="admin-search-input" value="<?php echo sanitizeInput($val); ?>" placeholder="Value" style="max-width: none;" required>
                            </div>
                            <button type="button" class="btn-icon btn-delete remove-spec-btn" style="flex-shrink: 0;" aria-label="Remove spec">
                                <span class="material-symbols-rounded">delete</span>
                            </button>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
            <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                <button type="submit" class="admin-btn admin-btn-primary">
                    <span class="material-symbols-rounded">save</span>
                    Save Product Info
                </button>
                <a href="index.php" class="admin-btn admin-btn-secondary">Cancel</a>
            </div>
        </form>
    </div>
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
        <div class="admin-card">
            <h3 class="admin-card-title">
                <span class="material-symbols-rounded">style</span>
                Product Variants
            </h3>
            <?php if (count($variants) > 0): ?>
                <div class="admin-table-wrapper">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Color / Specs</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th style="text-align: center;">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($variants as $var): ?>
                                <tr>
                                    <td>
                                        <div style="display: flex; flex-direction: column;">
                                            <strong style="font-weight: 500;"><?php echo sanitizeInput($var['color']); ?></strong>
                                            <span style="font-size: 0.8rem; color: var(--text-secondary-color);">
                                                <?php echo $var['ram_gb']; ?>GB RAM / <?php echo $var['storage_gb']; ?>GB
                                            </span>
                                        </div>
                                    </td>
                                    <td style="font-weight: 600;">â‚¹<?php echo number_format($var['price'], 2); ?></td>
                                    <td>
                                        <?php if ($var['stock_quantity'] <= 5): ?>
                                            <span class="admin-badge admin-badge-danger"><?php echo $var['stock_quantity']; ?> left</span>
                                        <?php else: ?>
                                            <span class="admin-badge admin-badge-success"><?php echo $var['stock_quantity']; ?> in stock</span>
                                        <?php endif; ?>
                                    </td>
                                    <td style="text-align: center;">
                                        <div class="admin-action-btn-group" style="justify-content: center;">
                                            <a href="edit-variant.php?id=<?php echo $var['variant_id']; ?>&product_id=<?php echo $productId; ?>" class="btn-icon" title="Edit Variant">
                                                <span class="material-symbols-rounded">edit</span>
                                            </a>
                                            <a href="delete-variant.php?id=<?php echo $var['variant_id']; ?>&product_id=<?php echo $productId; ?>" class="btn-icon btn-delete" title="Delete Variant" onclick="return confirm('Are you sure you want to delete this variant?');">
                                                <span class="material-symbols-rounded">delete</span>
                                            </a>
                                        </div>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php else: ?>
                <p style="color: var(--text-secondary-color); font-size: 0.9rem; text-align: center; margin: 1rem 0;">No variants configured yet.</p>
            <?php endif; ?>
        </div>
        <div class="admin-card">
            <h3 class="admin-card-title">
                <span class="material-symbols-rounded">add_circle</span>
                Add Variant
            </h3>
            <form action="<?php echo $projectRoot; ?>server/api/admin/products.php" method="POST" class="crud-form" data-redirect="edit.php?id=<?php echo $productId; ?>" enctype="multipart/form-data">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="action" value="add_variant">
                <input type="hidden" name="product_id" value="<?php echo $productId; ?>">
                <div class="admin-form-group">
                    <label for="variant_color" class="admin-label">Color Name <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">palette</span>
                        <input type="text" id="variant_color" name="color" class="admin-search-input" placeholder="e.g. Sage Green" style="max-width: none;" required>
                    </div>
                </div>
                <div class="admin-form-group">
                    <label for="variant_images" class="admin-label">Upload Color Images (Multiple)</label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">photo_library</span>
                        <input type="file" id="variant_images" name="variant_images[]" class="admin-search-input" accept="image/*" multiple style="max-width: none;">
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div class="admin-form-group">
                        <label for="var_storage_gb" class="admin-label">Storage (GB)</label>
                        <div class="admin-input-wrapper">
                            <span class="material-symbols-rounded admin-input-icon">sd_card</span>
                            <input type="number" id="var_storage_gb" name="storage_gb" class="admin-search-input" placeholder="256" style="max-width: none;" required>
                        </div>
                    </div>
                    <div class="admin-form-group">
                        <label for="var_ram_gb" class="admin-label">RAM (GB)</label>
                        <div class="admin-input-wrapper">
                            <span class="material-symbols-rounded admin-input-icon">memory</span>
                            <input type="number" id="var_ram_gb" name="ram_gb" class="admin-search-input" placeholder="12" style="max-width: none;" required>
                        </div>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
                    <div class="admin-form-group">
                        <label for="var_price" class="admin-label">Price (INR â‚¹)</label>
                        <div class="admin-input-wrapper">
                            <span class="material-symbols-rounded admin-input-icon">payments</span>
                            <input type="number" step="0.01" id="var_price" name="price" class="admin-search-input" placeholder="99999.00" style="max-width: none;" required>
                        </div>
                    </div>
                    <div class="admin-form-group">
                        <label for="var_stock" class="admin-label">Stock</label>
                        <div class="admin-input-wrapper">
                            <span class="material-symbols-rounded admin-input-icon">inventory</span>
                            <input type="number" id="var_stock" name="stock_quantity" class="admin-search-input" placeholder="50" style="max-width: none;" required>
                        </div>
                    </div>
                </div>
                <button type="submit" class="admin-btn admin-btn-primary" style="width: 100%;">
                    <span class="material-symbols-rounded">add</span>
                    Add Color Variant
                </button>
            </form>
        </div>
    </div>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
