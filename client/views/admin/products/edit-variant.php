<?php
$pageTitle = "Edit Variant";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$variantId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$productId = isset($_GET['product_id']) ? (int)$_GET['product_id'] : 0;
if ($variantId <= 0 || $productId <= 0) {
    header("Location: edit.php?id=" . $productId);
    exit;
}
try {
    $varStmt = $db->prepare("SELECT * FROM product_variants WHERE variant_id = :variant_id AND product_id = :product_id");
    $varStmt->execute([
        'variant_id' => $variantId,
        'product_id' => $productId
    ]);
    $variant = $varStmt->fetch();
    if (!$variant) {
        header("Location: edit.php?id=" . $productId);
        exit;
    }
    $prodStmt = $db->prepare("
        SELECT p.product_name, b.brand_name
        FROM products p
        LEFT JOIN brands b ON p.brand_id = b.brand_id
        WHERE p.product_id = :product_id
    ");
    $prodStmt->execute(['product_id' => $productId]);
    $product = $prodStmt->fetch();
    $imgStmt = $db->prepare("SELECT * FROM product_color_images WHERE product_id = :product_id AND color = :color");
    $imgStmt->execute([
        'product_id' => $productId,
        'color' => $variant['color']
    ]);
    $images = $imgStmt->fetchAll();
} catch (PDOException $e) {
    error_log("Load variant details error: " . $e->getMessage());
    header("Location: edit.php?id=" . $productId);
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Edit Variant</h1>
        <p class="admin-page-desc">Modify variant specifications, pricing, stock, and photos for <strong><?php echo sanitizeInput($product['product_name']); ?></strong> (<?php echo sanitizeInput($variant['color']); ?>).</p>
    </div>
    <a href="edit.php?id=<?php echo $productId; ?>" class="admin-btn admin-btn-secondary">
        <span class="material-symbols-rounded">arrow_back</span>
        Back to Product
    </a>
</div>
<div class="details-layout" style="grid-template-columns: 3fr 2fr;">
    <div class="admin-card">
        <div id="alert-container"></div>
        <form action="<?php echo $projectRoot; ?>server/api/admin/products.php" method="POST" class="crud-form" data-redirect="edit-variant.php?id=<?php echo $variantId; ?>&product_id=<?php echo $productId; ?>" enctype="multipart/form-data">
            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
            <input type="hidden" name="action" value="edit_variant">
            <input type="hidden" name="variant_id" value="<?php echo $variantId; ?>">
            <input type="hidden" name="product_id" value="<?php echo $productId; ?>">
            <h3 class="admin-card-title">
                <span class="material-symbols-rounded">tune</span>
                Variant Configuration
            </h3>
            <div class="admin-form-group">
                <label for="color" class="admin-label">Color Name <span style="color: #c5221f;">*</span></label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">palette</span>
                    <input type="text" id="color" name="color" class="admin-search-input" value="<?php echo sanitizeInput($variant['color']); ?>" style="max-width: none;" required>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;" class="admin-grid-responsive">
                <div class="admin-form-group">
                    <label for="storage_gb" class="admin-label">Storage (GB) <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">sd_card</span>
                        <input type="number" id="storage_gb" name="storage_gb" class="admin-search-input" value="<?php echo $variant['storage_gb']; ?>" style="max-width: none;" required>
                    </div>
                </div>
                <div class="admin-form-group">
                    <label for="ram_gb" class="admin-label">RAM (GB) <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">memory</span>
                        <input type="number" id="ram_gb" name="ram_gb" class="admin-search-input" value="<?php echo $variant['ram_gb']; ?>" style="max-width: none;" required>
                    </div>
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;" class="admin-grid-responsive">
                <div class="admin-form-group">
                    <label for="price" class="admin-label">Price (INR â‚¹) <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">payments</span>
                        <input type="number" step="0.01" id="price" name="price" class="admin-search-input" value="<?php echo $variant['price']; ?>" style="max-width: none;" required>
                    </div>
                </div>
                <div class="admin-form-group">
                    <label for="stock_quantity" class="admin-label">Stock Quantity <span style="color: #c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">inventory</span>
                        <input type="number" id="stock_quantity" name="stock_quantity" class="admin-search-input" value="<?php echo $variant['stock_quantity']; ?>" style="max-width: none;" required>
                    </div>
                </div>
            </div>
            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">
            <div class="admin-form-group" style="margin-bottom: 2rem;">
                <label for="variant_images" class="admin-label">Add More Images to Gallery</label>
                <div class="admin-input-wrapper">
                    <span class="material-symbols-rounded admin-input-icon">photo_library</span>
                    <input type="file" id="variant_images" name="variant_images[]" class="admin-search-input" accept="image/*" multiple style="max-width: none;">
                </div>
            </div>
            <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                <button type="submit" class="admin-btn admin-btn-primary">
                    <span class="material-symbols-rounded">save</span>
                    Save Variant Details
                </button>
                <a href="edit.php?id=<?php echo $productId; ?>" class="admin-btn admin-btn-secondary">Cancel</a>
            </div>
        </form>
    </div>
    <div class="admin-card">
        <h3 class="admin-card-title">
            <span class="material-symbols-rounded">collections</span>
            Variant Images Gallery
        </h3>
        <?php if (count($images) > 0): ?>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 1rem;">
                <?php foreach ($images as $img): ?>
                    <div style="position: relative; border: 1px solid rgba(0,0,0,0.08); border-radius: 12px; overflow: hidden; background-color: #f8fafc; padding: 6px; text-align: center;">
                        <img src="<?php echo $clientPrefix; ?>assets/media/products/<?php echo sanitizeInput($img['image_url']); ?>" alt="Variant photo" style="width: 100%; height: 90px; object-fit: contain; border-radius: 8px;">
                        <div style="margin-top: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                            <?php if (!empty($img['is_thumbnail'])): ?>
                                <span class="admin-badge admin-badge-success" style="font-size: 0.7rem; padding: 0.15rem 0.4rem;">Main</span>
                            <?php else: ?>
                                <span></span>
                            <?php endif; ?>
                            <a href="delete-image.php?id=<?php echo $img['image_id']; ?>&variant_id=<?php echo $variantId; ?>&product_id=<?php echo $productId; ?>" class="btn-icon btn-delete" title="Delete Image" style="width: 28px; height: 28px;" onclick="return confirm('Delete this image?');">
                                <span class="material-symbols-rounded" style="font-size: 1rem;">delete</span>
                            </a>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php else: ?>
            <div class="admin-empty-state" style="padding: 2rem 1rem;">
                <div class="admin-empty-icon" style="width: 48px; height: 48px;">
                    <span class="material-symbols-rounded">no_photography</span>
                </div>
                <p class="admin-empty-desc">No images uploaded for this color variant yet.</p>
            </div>
        <?php endif; ?>
    </div>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
