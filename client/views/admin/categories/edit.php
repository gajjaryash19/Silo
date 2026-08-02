<?php
$pageTitle = "Edit Category";
$pageName = "Categories";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$categoryId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($categoryId <= 0) {
    header("Location: index.php");
    exit;
}
try {
    $stmt = $db->prepare("SELECT * FROM categories WHERE category_id = :category_id");
    $stmt->execute(['category_id' => $categoryId]);
    $category = $stmt->fetch();
    if (!$category) {
        header("Location: index.php");
        exit;
    }
} catch (PDOException $e) {
    error_log("Load category edit details DB error: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Edit Category</h1>
        <p class="admin-page-desc">Modify settings for category: <strong><?php echo sanitizeInput($category['category_name']); ?></strong>.</p>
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
        <input type="hidden" name="action" value="edit">
        <input type="hidden" name="category_id" value="<?php echo $category['category_id']; ?>">
        <div class="admin-form-group">
            <label for="category_name" class="admin-label">Category Name <span style="color: #c5221f;">*</span></label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">widgets</span>
                <input type="text" id="category_name" name="category_name" class="admin-search-input" value="<?php echo sanitizeInput($category['category_name']); ?>" style="max-width: none;" required>
            </div>
        </div>
        <div class="admin-form-group" style="margin-bottom: 2rem;">
            <label for="description" class="admin-label">Description</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">description</span>
                <textarea id="description" name="description" class="admin-search-input" style="max-width: none; min-height: 110px; padding: 0.75rem 1rem 0.75rem 2.85rem; resize: vertical; border-radius: 12px;"><?php echo sanitizeInput($category['description']); ?></textarea>
            </div>
        </div>
        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="admin-btn admin-btn-primary">
                <span class="material-symbols-rounded">save</span>
                Save Changes
            </button>
            <a href="index.php" class="admin-btn admin-btn-secondary">Cancel</a>
        </div>
    </form>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
