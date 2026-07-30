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

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Edit Variant</h1>
        <p class="panel-desc">Modify variant specifications, pricing, stock, and photos for <strong><?php echo sanitizeInput($product['product_name']); ?></strong> (<?php echo sanitizeInput($variant['color']); ?>).</p>
    </div>
</div>

<div style="display: grid; grid-template-columns: 3fr 2fr; gap: 2rem; align-items: start;">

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
                <input type="file" id="variant_images" name="variant_images[]" accept="image
