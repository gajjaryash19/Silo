<?php
$pageTitle = "Edit Category";
$pageName = "Categories";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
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

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Edit Category</h1>
        <p class="panel-desc">Modify settings for category: <?php echo sanitizeInput($category['category_name']); ?>.</p>
    </div>
</div>

<div class="panel-card" style="max-width: 600px;">
    <div id="alert-container"></div>

    <form action="<?php echo $relativePrefix; ?>api/admin/categories.php" method="POST" class="crud-form" data-redirect="index.php">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="edit">
        <input type="hidden" name="category_id" value="<?php echo $category['category_id']; ?>">

        <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="category_name" style="font-weight: 500; font-size: 0.95rem;">Category Name</label>
            <input type="text" id="category_name" name="category_name" class="admin-search-input" value="<?php echo sanitizeInput($category['category_name']); ?>" style="max-width: none;" required>
        </div>

        <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="description" style="font-weight: 500; font-size: 0.95rem;">Description</label>
            <textarea id="description" name="description" class="admin-search-input" style="max-width: none; min-height: 100px; padding: 0.75rem 1rem; resize: vertical; border-radius: 8px;"><?php echo sanitizeInput($category['description']); ?></textarea>
        </div>

        <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="btn-pill btn-pill-primary">
                <span class="material-symbols-rounded">save</span>
                Save Changes
            </button>
            <a href="index.php" class="btn-pill btn-secondary">Cancel</a>
        </div>
    </form>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
