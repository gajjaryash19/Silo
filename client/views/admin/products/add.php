<?php
$pageTitle = "Add Product";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
try {
    $brands = $db->query("SELECT brand_id, brand_name FROM brands ORDER BY brand_name ASC")->fetchAll();
    $categories = $db->query("SELECT category_id, category_name FROM categories ORDER BY category_name ASC")->fetchAll();
} catch (PDOException $e) {
    error_log("Failed to load brands/categories list dropdown data: " . $e->getMessage());
    $brands = [];
    $categories = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Add Product</h1>
        <p class="admin-page-desc">Create a new product listing, define technical specifications, and configure the starting variant.</p>
    </div>
    <a href="index.php" class="admin-btn admin-btn-secondary">
        <span class="material-symbols-rounded">arrow_back</span>
        Back to Products
    </a>
</div>
<div class="admin-card">
    <div id="alert-container"></div>
    <form action="<?php echo $projectRoot; ?>server/api/admin/products.php" method="POST" class="crud-form" data-redirect="index.php" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">
        <h3 class="admin-card-title">
            <span class="material-symbols-rounded">info</span>
            Product Information
        </h3>
        <div class="admin-form-group">
            <label for="product_name" class="admin-label">Product Name <span style="color: #c5221f;">*</span></label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">smartphone</span>
                <input type="text" id="product_name" name="product_name" class="admin-search-input" placeholder="e.g. Galaxy S25 Ultra" style="max-width: none;" required>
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
                            <option value="<?php echo $b['brand_id']; ?>"><?php echo sanitizeInput($b['brand_name']); ?></option>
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
                            <option value="<?php echo $c['category_id']; ?>"><?php echo sanitizeInput($c['category_name']); ?></option>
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
                        <option value="">Standard Active</option>
                        <option value="New">New</option>
                        <option value="Hot">Hot</option>
                        <option value="Trending">Trending</option>
                    </select>
                </div>
            </div>
        </div>
        <div class="admin-form-group">
            <label for="description" class="admin-label">Product Description</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">notes</span>
                <textarea id="description" name="description" class="admin-search-input" placeholder="Enter marketing description..." style="max-width: none; min-height: 110px; padding: 0.75rem 1rem 0.75rem 2.85rem; resize: vertical; border-radius: 12px;"></textarea>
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
            <?php
            $defaultSpecs = [
                'Processor' => '',
                'Display' => '',
                'Battery' => '',
                'Camera' => ''
            ];
            foreach ($defaultSpecs as $key => $val): ?>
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
        </div>
        <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">
        <h3 class="admin-card-title">
            <span class="material-symbols-rounded">style</span>
            Starting Color Variant
        </h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;" class="admin-grid-responsive">
            <div class="admin-form-group">
                <label for="color" class="admin-label">Color Name <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">palette</span>
                    <input type="text" id="color" name="color" class="admin-search-input" placeholder="e.g. Titanium Black" style="max-width: none;" required>
                </div>
            </div>
            <div class="admin-form-group">
                <label for="variant_images" class="admin-label">Variant Color Images (Multiple)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">photo_library</span>
                    <input type="file" id="variant_images" name="variant_images[]" class="admin-search-input" accept="image/*" multiple style="max-width: none;">
                </div>
            </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;" class="admin-grid-responsive">
            <div class="admin-form-group">
                <label for="storage_gb" class="admin-label">Storage (GB) <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">sd_card</span>
                    <input type="number" id="storage_gb" name="storage_gb" class="admin-search-input" placeholder="e.g. 256" style="max-width: none;" required>
                </div>
            </div>
            <div class="admin-form-group">
                <label for="ram_gb" class="admin-label">RAM (GB) <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">memory</span>
                    <input type="number" id="ram_gb" name="ram_gb" class="admin-search-input" placeholder="e.g. 12" style="max-width: none;" required>
                </div>
            </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;" class="admin-grid-responsive">
            <div class="admin-form-group">
                <label for="price" class="admin-label">Price (INR â‚¹) <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">payments</span>
                    <input type="number" step="0.01" id="price" name="price" class="admin-search-input" placeholder="e.g. 129999.00" style="max-width: none;" required>
                </div>
            </div>
            <div class="admin-form-group">
                <label for="stock_quantity" class="admin-label">Initial Stock Quantity <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">inventory</span>
                    <input type="number" id="stock_quantity" name="stock_quantity" class="admin-search-input" placeholder="e.g. 50" style="max-width: none;" required>
                </div>
            </div>
        </div>
        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="admin-btn admin-btn-primary">
                <span class="material-symbols-rounded">save</span>
                Save Product
            </button>
            <a href="index.php" class="admin-btn admin-btn-secondary">Cancel</a>
        </div>
    </form>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
