<?php
$pageTitle = "Add Brand";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';
?>

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Add Brand</h1>
        <p class="panel-desc">Create a new manufacturer brand partner for the mobile store catalog.</p>
    </div>
</div>

<div class="panel-card" style="max-width: 600px;">
    <div id="alert-container"></div>

    <form action="<?php echo $relativePrefix; ?>api/admin/brands.php" method="POST" class="crud-form" data-redirect="index.php" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">

        <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="brand_name" style="font-weight: 500; font-size: 0.95rem;">Brand Name</label>
            <input type="text" id="brand_name" name="brand_name" class="admin-search-input" placeholder="e.g. Sony" style="max-width: none;" required>
        </div>

        <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="brand_logo" style="font-weight: 500; font-size: 0.95rem;">Brand Logo Image</label>
            <input type="file" id="brand_logo" name="brand_logo" accept="image/*" class="admin-search-input" style="max-width: none; padding: 0.5rem 1rem;" required>
            <small style="color: var(--text-secondary-color); font-size: 0.8rem;">Upload a clean PNG, JPG, or WEBP logo. Max file size: 5MB.</small>
        </div>

        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="btn-pill btn-pill-primary">
                <span class="material-symbols-rounded">save</span>
                Save Brand
            </button>
            <a href="index.php" class="btn-pill btn-secondary">Cancel</a>
        </div>
    </form>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
