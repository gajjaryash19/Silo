<?php
$pageTitle = "Edit Product";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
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

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Edit Product</h1>
        <p class="panel-desc">Update catalog settings, details, specifications, and add variants for
            <?php echo sanitizeInput($product['product_name']); ?>.
        </p>
    </div>
</div>

<div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; align-items: start;">

    <div class="panel-card">
        <div id="alert-container"></div>

        <form action="<?php echo $relativePrefix; ?>api/admin/products.php" method="POST" class="crud-form"
            data-redirect="index.php">
            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
            <input type="hidden" name="action" value="edit">
            <input type="hidden" name="product_id" value="<?php echo $product['product_id']; ?>">

            <h3 style="font-size: 1.15rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--primary-color);">
                Product Information</h3>

            <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="product_name" style="font-weight: 500; font-size: 0.95rem;">Product Name</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">smartphone</span>
                    <input type="text" id="product_name" name="product_name" class="admin-search-input"
                        value="<?php echo sanitizeInput($product['product_name']); ?>" style="max-width: none;"
                        required>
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
                                <option value="<?php echo $b['brand_id']; ?>" <?php echo $product['brand_id'] == $b['brand_id'] ? 'selected' : ''; ?>>
                                    <?php echo sanitizeInput($b['brand_name']); ?>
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
                                <option value="<?php echo $c['category_id']; ?>" <?php echo $product['category_id'] == $c['category_id'] ? 'selected' : ''; ?>>
                                    <?php echo sanitizeInput($c['category_name']); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>
            </div>

            <div class="form-group"
                style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; max-width: 300px;">
                <label for="status" style="font-weight: 500; font-size: 0.95rem;">Status Tag (Optional)</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">tag</span>
                    <select id="status" name="status" class="admin-search-input"
                        style="max-width: none; background-color: #fff;">
                        <option value="" <?php echo empty($product['status']) ? 'selected' : ''; ?>>Standard Active
                        </option>
                        <option value="New" <?php echo $product['status'] === 'New' ? 'selected' : ''; ?>>New</option>
                        <option value="Hot" <?php echo $product['status'] === 'Hot' ? 'selected' : ''; ?>>Hot</option>
                        <option value="Trending" <?php echo $product['status'] === 'Trending' ? 'selected' : ''; ?>>
                            Trending</option>
                    </select>
                </div>
            </div>

            <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="description" style="font-weight: 500; font-size: 0.95rem;">Description</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">notes</span>
                    <textarea id="description" name="description" class="admin-search-input"
                        style="max-width: none; min-height: 100px; padding: 0.75rem 1rem 0.75rem 2.75rem; resize: vertical; border-radius: 8px;"><?php echo sanitizeInput($product['description']); ?></textarea>
                </div>
            </div>

            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="font-size: 1.15rem; font-weight: 500; color: var(--primary-color);">Product Specifications
                </h3>
                <button type="button" class="btn-pill btn-secondary" id="add-spec-btn"
                    style="padding: 0.4rem 1rem; font-size: 0.85rem;">
                    <span class="material-symbols-rounded">add</span> Add Specification
                </button>
            </div>

            <div id="specs-container" style="margin-bottom: 2rem;">
                <?php if (count($specs) > 0): ?>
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
                            <button type="button" class="btn-icon btn-delete remove-spec-btn" style="flex-shrink: 0;">
                                <span class="material-symbols-rounded">delete</span>
                            </button>
                        </div>
                    <?php endforeach; ?>
                <?php else: ?>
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
                            <button type="button" class="btn-icon btn-delete remove-spec-btn" style="flex-shrink: 0;">
                                <span class="material-symbols-rounded">delete</span>
                            </button>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>

            <div style="display: flex; gap: 1rem; margin-top: 3rem;">
                <button type="submit" class="btn-pill btn-pill-primary">
                    <span class="material-symbols-rounded">save</span>
                    Save Product Info
                </button>
                <a href="index.php" class="btn-pill btn-secondary">Cancel</a>
            </div>
        </form>
    </div>

    <div style="display: flex; flex-direction: column; gap: 2rem;">

        <div class="panel-card" style="border: 1px solid rgba(0, 0, 0, 0.08); padding: 1.5rem; border-radius: 16px;">
            <h3 style="font-size: 1.15rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--primary-color);">Add
                Color Variant</h3>

            <form action="<?php echo $relativePrefix; ?>api/admin/products.php" method="POST"
                class="crud-form" data-redirect="edit.php?id=<?php echo $product['product_id']; ?>"
                enctype="multipart/form-data">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="action" value="add_variant">
                <input type="hidden" name="product_id" value="<?php echo $product['product_id']; ?>">

                <div class="form-group"
                    style="margin-bottom: 1rem; display: flex; flex-direction: column; gap: 0.35rem;">
                    <label for="color" style="font-weight: 500; font-size: 0.9rem;">Color Name</label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">palette</span>
                        <input type="text" id="color" name="color" class="admin-search-input"
                            placeholder="e.g. Sage Green" style="max-width: none;" required>
                    </div>
                </div>

                <div class="form-group"
                    style="margin-bottom: 1rem; display: flex; flex-direction: column; gap: 0.35rem;">
                    <label for="variant_images" style="font-weight: 500; font-size: 0.9rem;">Upload Images
                        (Multiple)</label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">photo_library</span>
                        <input type="file" id="variant_images" name="variant_images[]" accept="image
