<?php
$pageTitle = "Add Product";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

try {
    $brands = $db->query("SELECT brand_id, brand_name FROM brands ORDER BY brand_name ASC")->fetchAll();
    $categories = $db->query("SELECT category_id, category_name FROM categories ORDER BY category_name ASC")->fetchAll();

    function getSpecIcon($key)
    {
        $k = strtolower(trim($key));
        if (strpos($k, 'processor') !== false || strpos($k, 'cpu') !== false || strpos($k, 'chip') !== false || strpos($k, 'soc') !== false) {
            return 'memory';
        }
        if (strpos($k, 'display') !== false || strpos($k, 'screen') !== false || strpos($k, 'refresh') !== false || strpos($k, 'resolution') !== false) {
            return 'smartphone';
        }
        if (strpos($k, 'battery') !== false || strpos($k, 'power') !== false || strpos($k, 'charge') !== false || strpos($k, 'charging') !== false) {
            return 'battery_charging_full';
        }
        if (strpos($k, 'camera') !== false || strpos($k, 'lens') !== false || strpos($k, 'video') !== false || strpos($k, 'megapixels') !== false) {
            return 'photo_camera';
        }
        return 'tune';
    }
} catch (PDOException $e) {
    error_log("Failed to load brands/categories list dropdown data: " . $e->getMessage());
    $brands = [];
    $categories = [];
}
?>

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Add Product</h1>
        <p class="panel-desc">Create a new product listing, define technical details, specifications, and variants.</p>
    </div>
</div>

<div class="panel-card">
    <div id="alert-container"></div>

    <form action="<?php echo $relativePrefix; ?>api/admin/products.php" method="POST" class="crud-form"
        data-redirect="index.php" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">

        <h3 style="font-size: 1.15rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--primary-color);">Product
            Information</h3>

        <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="product_name" style="font-weight: 500; font-size: 0.95rem;">Product Name</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">smartphone</span>
                <input type="text" id="product_name" name="product_name" class="admin-search-input"
                    placeholder="e.g. Galaxy S25 Ultra" style="max-width: none;" required>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="brand_id" style="font-weight: 500; font-size: 0.95rem;">Brand</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">copyright</span>
                    <select id="brand_id" name="brand_id" class="admin-search-input"
                        style="max-width: none; background-color: #fff;" required>
                        <option value="">Select Brand</option>
                        <?php foreach ($brands as $b): ?>
                            <option value="<?php echo $b['brand_id']; ?>"><?php echo sanitizeInput($b['brand_name']); ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="category_id" style="font-weight: 500; font-size: 0.95rem;">Category</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">category</span>
                    <select id="category_id" name="category_id" class="admin-search-input"
                        style="max-width: none; background-color: #fff;" required>
                        <option value="">Select Category</option>
                        <?php foreach ($categories as $c): ?>
                            <option value="<?php echo $c['category_id']; ?>">
                                <?php echo sanitizeInput($c['category_name']); ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="status" style="font-weight: 500; font-size: 0.95rem;">Status Tag (Optional)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">tag</span>
                    <select id="status" name="status" class="admin-search-input"
                        style="max-width: none; background-color: #fff;">
                        <option value="">Standard Active</option>
                        <option value="New">New</option>
                        <option value="Hot">Hot</option>
                        <option value="Trending">Trending</option>
                    </select>
                </div>
            </div>
        </div>

        <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="description" style="font-weight: 500; font-size: 0.95rem;">Description</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">notes</span>
                <textarea id="description" name="description" class="admin-search-input"
                    placeholder="Enter marketing copy description..."
                    style="max-width: none; min-height: 100px; padding: 0.75rem 1rem 0.75rem 2.75rem; resize: vertical; border-radius: 8px;"></textarea>
            </div>
        </div>

        <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">

        <!-- Specifications Section -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
            <h3 style="font-size: 1.15rem; font-weight: 500; color: var(--primary-color);">Product Specifications</h3>
            <button type="button" class="btn-pill btn-secondary" id="add-spec-btn"
                style="padding: 0.4rem 1rem; font-size: 0.85rem;">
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
                        <input type="text" name="spec_keys[]" class="admin-search-input"
                            value="<?php echo sanitizeInput($key); ?>" placeholder="Key" style="max-width: none;" required>
                    </div>
                    <div class="admin-input-wrapper" style="flex: 1;">
                        <span class="material-symbols-rounded admin-input-icon">label</span>
                        <input type="text" name="spec_values[]" class="admin-search-input"
                            value="<?php echo sanitizeInput($val); ?>" placeholder="Value" style="max-width: none;"
                            required>
                    </div>
                    <button type="button" class="btn-icon btn-delete remove-spec-btn" style="flex-shrink: 0;">
                        <span class="material-symbols-rounded">delete</span>
                    </button>
                </div>
            <?php endforeach; ?>
        </div>

        <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">

        <!-- Starting Variant Section -->
        <h3 style="font-size: 1.15rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--primary-color);">Starting
            Variant</h3>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="color" style="font-weight: 500; font-size: 0.95rem;">Color Name</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">palette</span>
                    <input type="text" id="color" name="color" class="admin-search-input"
                        placeholder="e.g. Titanium Black" style="max-width: none;" required>
                </div>
            </div>
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="variant_images" style="font-weight: 500; font-size: 0.95rem;">Variant Color Images
                    (Multiple)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">photo_library</span>
                    <input type="file" id="variant_images" name="variant_images[]" accept="image/*"
                        class="admin-search-input" style="max-width: none; padding: 0.45rem 0.8rem 0.45rem 2.75rem;"
                        multiple required>
                </div>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="storage_gb" style="font-weight: 500; font-size: 0.95rem;">Storage (GB)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">sd_card</span>
                    <input type="number" id="storage_gb" name="storage_gb" class="admin-search-input"
                        placeholder="e.g. 256" style="max-width: none;" required>
                </div>
            </div>
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="ram_gb" style="font-weight: 500; font-size: 0.95rem;">RAM (GB)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">memory</span>
                    <input type="number" id="ram_gb" name="ram_gb" class="admin-search-input" placeholder="e.g. 12"
                        style="max-width: none;" required>
                </div>
            </div>
            <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="stock_quantity" style="font-weight: 500; font-size: 0.95rem;">Stock Qty</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">inventory_2</span>
                    <input type="number" id="stock_quantity" name="stock_quantity" class="admin-search-input"
                        placeholder="e.g. 50" style="max-width: none;" required>
                </div>
            </div>
        </div>

        <div class="form-group"
            style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem; max-width: 300px;">
            <label for="price" style="font-weight: 500; font-size: 0.95rem;">Price (INR ₹)</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">currency_rupee</span>
                <input type="number" step="0.01" id="price" name="price" class="admin-search-input"
                    placeholder="e.g. 74999.00" style="max-width: none;" required>
            </div>
        </div>

        <div style="display: flex; gap: 1rem; margin-top: 3rem;">
            <button type="submit" class="btn-pill btn-pill-primary">
                <span class="material-symbols-rounded">save</span>
                Save Product
            </button>
            <a href="index.php" class="btn-pill btn-secondary">Cancel</a>
        </div>
    </form>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>