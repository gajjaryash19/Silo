<?php
$pageTitle = "Edit Variant";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

$variantId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$productId = isset($_GET['product_id']) ? (int)$_GET['product_id'] : 0;

if ($variantId <= 0 || $productId <= 0) {
    header("Location: edit.php?id=" . $productId);
    exit;
}

try {
    // Fetch variant details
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
    
    // Fetch product name and brand
    $prodStmt = $db->prepare("
        SELECT p.product_name, b.brand_name 
        FROM products p 
        LEFT JOIN brands b ON p.brand_id = b.brand_id 
        WHERE p.product_id = :product_id
    ");
    $prodStmt->execute(['product_id' => $productId]);
    $product = $prodStmt->fetch();
    
    // Fetch all gallery images for this variant color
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

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Edit Variant</h1>
        <p class="panel-desc">Modify variant specifications, pricing, stock, and photos for <strong><?php echo sanitizeInput($product['product_name']); ?></strong> (<?php echo sanitizeInput($variant['color']); ?>).</p>
    </div>
</div>

<div style="display: grid; grid-template-columns: 3fr 2fr; gap: 2rem; align-items: start;">
    
    <!-- Edit Form Card -->
    <div class="panel-card">
        <div id="alert-container"></div>

        <form action="<?php echo $relativePrefix; ?>api/admin/products.php" method="POST" class="crud-form" data-redirect="edit-variant.php?id=<?php echo $variantId; ?>&product_id=<?php echo $productId; ?>" enctype="multipart/form-data">
            <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
            <input type="hidden" name="action" value="edit_variant">
            <input type="hidden" name="variant_id" value="<?php echo $variantId; ?>">
            <input type="hidden" name="product_id" value="<?php echo $productId; ?>">

            <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="color" style="font-weight: 500; font-size: 0.95rem;">Color Name</label>
                <input type="text" id="color" name="color" class="admin-search-input" value="<?php echo sanitizeInput($variant['color']); ?>" style="max-width: none;" required>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label for="storage_gb" style="font-weight: 500; font-size: 0.95rem;">Storage (GB)</label>
                    <input type="number" id="storage_gb" name="storage_gb" class="admin-search-input" value="<?php echo $variant['storage_gb']; ?>" style="max-width: none;" required>
                </div>
                <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label for="ram_gb" style="font-weight: 500; font-size: 0.95rem;">RAM (GB)</label>
                    <input type="number" id="ram_gb" name="ram_gb" class="admin-search-input" value="<?php echo $variant['ram_gb']; ?>" style="max-width: none;" required>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;">
                <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label for="price" style="font-weight: 500; font-size: 0.95rem;">Price (INR ₹)</label>
                    <input type="number" step="0.01" id="price" name="price" class="admin-search-input" value="<?php echo $variant['price']; ?>" style="max-width: none;" required>
                </div>
                <div class="form-group" style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label for="stock_quantity" style="font-weight: 500; font-size: 0.95rem;">Stock Quantity</label>
                    <input type="number" id="stock_quantity" name="stock_quantity" class="admin-search-input" value="<?php echo $variant['stock_quantity']; ?>" style="max-width: none;" required>
                </div>
            </div>

            <hr style="border: 0; border-top: 1px solid rgba(0,0,0,0.08); margin: 2rem 0;">

            <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
                <label for="variant_images" style="font-weight: 500; font-size: 0.95rem;">Add More Images to Gallery</label>
                <input type="file" id="variant_images" name="variant_images[]" accept="image/*" class="admin-search-input" style="max-width: none; padding: 0.5rem 1rem;" multiple>
                <small style="color: var(--text-secondary-color); font-size: 0.8rem;">Upload supplementary photos for this color variant. JPG, PNG, WEBP allowed.</small>
            </div>

            <div style="display: flex; gap: 1rem; margin-top: 3rem;">
                <button type="submit" class="btn-pill btn-pill-primary">
                    <span class="material-symbols-rounded">save</span>
                    Save Variant
                </button>
                <a href="edit.php?id=<?php echo $productId; ?>" class="btn-pill btn-secondary">Back to Product</a>
            </div>
        </form>
    </div>

    <!-- Gallery / Images List Column -->
    <div class="panel-card" style="border: 1px solid rgba(0, 0, 0, 0.08); padding: 1.5rem; border-radius: 16px;">
        <h3 style="font-size: 1.15rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--text-primary-color);">Color Gallery</h3>
        
        <?php if (count($images) > 0): ?>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 1rem;">
                <?php foreach ($images as $img): ?>
                    <div style="position: relative; border: 1px solid rgba(0,0,0,0.08); border-radius: 8px; padding: 4px; display: flex; flex-direction: column; align-items: center; background-color: #f1f3f4;">
                        <div style="width: 100%; height: 80px; display: flex; align-items: center; justify-content: center; background-color: #fff; border-radius: 4px; overflow: hidden; margin-bottom: 0.5rem;">
                            <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($img['image_url']); ?>" style="max-width: 100%; max-height: 100%; object-fit: contain;">
                        </div>
                        
                        <?php if ($img['is_thumbnail'] == 1): ?>
                            <span class="badge badge-success" style="font-size: 0.65rem; padding: 0.1rem 0.35rem; margin-bottom: 0.25rem;">Thumbnail</span>
                        <?php else: ?>
                            <a href="delete-image.php?id=<?php echo $img['image_id']; ?>&variant_id=<?php echo $variantId; ?>&product_id=<?php echo $productId; ?>" 
                               style="font-size: 0.75rem; color: #c5221f; text-decoration: none; font-weight: 500; display: inline-flex; align-items: center; gap: 0.15rem;" 
                               onclick="return confirm('Delete this image?');">
                                <span class="material-symbols-rounded" style="font-size: 0.85rem;">delete</span> Delete
                            </a>
                        <?php endif; ?>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php else: ?>
            <p style="color: var(--text-secondary-color); font-size: 0.9rem;">No gallery images found for this variant color.</p>
        <?php endif; ?>
    </div>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
