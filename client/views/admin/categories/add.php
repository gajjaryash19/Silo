<?php
$pageTitle = "Add Category";
$pageName = "Categories";
include dirname(__DIR__) . '/includes/admin-header.php';
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Add Category</h1>
        <p class="admin-page-desc">Create a new category segment for products in the catalog.</p>
    </div>
    <a href="index.php" class="admin-btn admin-btn-secondary">
        <span class="material-symbols-rounded">arrow_back</span>
        Back to Categories
    </a>
</div>
<div class="admin-card" style="max-width: 640px;">
    <div id="alert-container"></div>
    <form action="<?php echo $projectRoot; ?>server/api/admin/categories.php" method="POST" class="crud-form" data-redirect="index.php">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">
        <div class="admin-form-group">
            <label for="category_name" class="admin-label">Category Name <span style="color: #c5221f;">*</span></label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">widgets</span>
                <input type="text" id="category_name" name="category_name" class="admin-search-input" placeholder="e.g. Smart Watches, Flagship Phones" style="max-width: none;" required>
            </div>
        </div>
        <div class="admin-form-group" style="margin-bottom: 2rem;">
            <label for="description" class="admin-label">Description</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">description</span>
                <textarea id="description" name="description" class="admin-search-input" placeholder="Description of the category segment..." style="max-width: none; min-height: 110px; padding: 0.75rem 1rem 0.75rem 2.85rem; resize: vertical; border-radius: 12px;"></textarea>
            </div>
        </div>
        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="admin-btn admin-btn-primary">
                <span class="material-symbols-rounded">save</span>
                Save Category
            </button>
            <a href="index.php" class="admin-btn admin-btn-secondary">Cancel</a>
        </div>
    </form>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
