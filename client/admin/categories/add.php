<?php
$pageTitle = "Add Category";
$pageName = "Categories";
include dirname(__DIR__) . '/includes/admin-header.php';
?>

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Add Category</h1>
        <p class="panel-desc">Create a new category segment for products in the catalog.</p>
    </div>
</div>

<div class="panel-card" style="max-width: 600px;">
    <div id="alert-container"></div>

    <form action="<?php echo $relativePrefix; ?>api/admin/categories.php" method="POST" class="crud-form"
        data-redirect="index.php">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="add">

        <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="category_name" style="font-weight: 500; font-size: 0.95rem;">Category Name</label>
            <input type="text" id="category_name" name="category_name" class="admin-search-input"
                placeholder="e.g. Smart Watches" style="max-width: none;" required>
        </div>

        <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="description" style="font-weight: 500; font-size: 0.95rem;">Description</label>
            <textarea id="description" name="description" class="admin-search-input"
                placeholder="Description of the category..."
                style="max-width: none; min-height: 100px; padding: 0.75rem 1rem; resize: vertical; border-radius: 8px;"></textarea>
        </div>

        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="btn-pill btn-pill-primary">
                <span class="material-symbols-rounded">save</span>
                Save Category
            </button>
            <a href="index.php" class="btn-pill btn-secondary">Cancel</a>
        </div>
    </form>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>