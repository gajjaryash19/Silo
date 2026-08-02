<?php
$pageTitle = "Add Brand";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Add Brand</h1>
        <p class="admin-page-desc">Create a new manufacturer brand partner for the mobile store catalog.</p>
    </div>
    <a href="index.php" class="admin-btn admin-btn-secondary">
        <span class="material-symbols-rounded">arrow_back</span>
        Back to Brands
    </a>
</div>
<div class="admin-card" style="max-width: 640px;">
    <div id="alert-container"></div>
    <form action="<?php echo $projectRoot; ?>server/api/admin/brands.php" method="POST" class="crud-form" data-redirect="index.php" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">
        <div class="admin-form-group">
            <label for="brand_name" class="admin-label">Brand Name <span style="color: #c5221f;">*</span></label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">copyright</span>
                <input type="text" id="brand_name" name="brand_name" class="admin-search-input" placeholder="e.g. Sony, Apple, Samsung" style="max-width: none;" required>
            </div>
        </div>
        <div class="admin-form-group" style="margin-bottom: 2rem;">
            <label for="brand_logo" class="admin-label">Brand Logo Image (Optional)</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">image</span>
                <input type="file" id="brand_logo" name="brand_logo" class="admin-search-input" accept="image/*" style="max-width: none;">
            </div>
        </div>
        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="admin-btn admin-btn-primary">
                <span class="material-symbols-rounded">save</span>
                Save Brand
            </button>
            <a href="index.php" class="admin-btn admin-btn-secondary">Cancel</a>
        </div>
    </form>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
