<?php
$pageTitle = "Categories Management";
$pageName = "Categories";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
$db = getDatabaseConnection();

$search = isset($_GET['search']) ? trim($_GET['search']) : '';

try {
    if ($search !== '') {
        $stmt = $db->prepare("SELECT * FROM categories WHERE category_name LIKE :search ORDER BY category_name ASC");
        $stmt->execute(['search' => "%$search%"]);
    } else {
        $stmt = $db->query("SELECT * FROM categories ORDER BY category_name ASC");
    }
    $categories = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Categories query error: " . $e->getMessage());
    $categories = [];
}
?>

<div class="panel-header">
    <div>
        <h1 class="panel-title">Categories</h1>
        <p class="panel-desc">Manage device catalogs, groups, and product descriptions.</p>
    </div>
    <a href="add.php" class="btn-pill btn-pill-primary">
        <span class="material-symbols-rounded">add</span>
        Add Category
    </a>
</div>

<div class="panel-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search categories..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>

    <?php if (count($categories) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 120px;">Category ID</th>
                        <th>Category Name</th>
                        <th>Description</th>
                        <th style="width: 120px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($categories as $cat): ?>
                        <tr>
                            <td>#<?php echo sanitizeInput($cat['category_id']); ?></td>
                            <td>
                                <span style="font-weight: 500;"><?php echo sanitizeInput($cat['category_name']); ?></span>
                            </td>
                            <td style="color: var(--text-secondary-color); max-width: 400px;"><?php echo sanitizeInput($cat['description']); ?></td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="edit.php?id=<?php echo $cat['category_id']; ?>" class="btn-icon" title="Edit">
                                        <span class="material-symbols-rounded">edit</span>
                                    </a>
                                    <a href="delete.php?id=<?php echo $cat['category_id']; ?>" class="btn-icon btn-delete" title="Delete" onclick="return confirm('Are you sure you want to delete this category?');">
                                        <span class="material-symbols-rounded">delete</span>
                                    </a>
                                </div>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="empty-state">
            <div class="empty-icon">
                <span class="material-symbols-rounded">widgets</span>
            </div>
            <h3 class="empty-title">No categories found</h3>
            <p class="empty-desc">No product categories matched your search criteria.</p>
        </div>
    <?php endif; ?>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
