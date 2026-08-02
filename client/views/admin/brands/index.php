<?php
$pageTitle = "Brands Management";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
try {
    if ($search !== '') {
        $stmt = $db->prepare("SELECT * FROM brands WHERE brand_name LIKE :search ORDER BY brand_name ASC");
        $stmt->execute(['search' => "%$search%"]);
    } else {
        $stmt = $db->query("SELECT * FROM brands ORDER BY brand_name ASC");
    }
    $brands = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Brands query error: " . $e->getMessage());
    $brands = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Brands</h1>
        <p class="admin-page-desc">Manage device manufacturers, edit logos, and add new brand partners.</p>
    </div>
    <a href="add.php" class="admin-btn admin-btn-primary">
        <span class="material-symbols-rounded">add</span>
        Add Brand
    </a>
</div>
<div class="admin-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search brands..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>
    <?php if (count($brands) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th style="width: 100px;">Brand ID</th>
                        <th style="width: 120px;">Logo</th>
                        <th>Brand Name</th>
                        <th style="width: 120px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($brands as $brand): ?>
                        <tr>
                            <td><strong>
                            <td>
                                <?php if (!empty($brand['brand_logo_url'])): ?>
                                    <div style="width: 56px; height: 36px; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; border: 1px solid rgba(0,0,0,0.06); border-radius: 8px; padding: 4px;">
                                        <img src="<?php echo $clientPrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>" alt="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                                    </div>
                                <?php else: ?>
                                    <span style="color: var(--text-secondary-color); font-size: 0.85rem; font-style: italic;">No logo</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <strong style="font-weight: 500;"><?php echo sanitizeInput($brand['brand_name']); ?></strong>
                            </td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="edit.php?id=<?php echo $brand['brand_id']; ?>" class="btn-icon" title="Edit Brand">
                                        <span class="material-symbols-rounded">edit</span>
                                    </a>
                                    <a href="delete.php?id=<?php echo $brand['brand_id']; ?>" class="btn-icon btn-delete" title="Delete Brand" onclick="return confirm('Are you sure you want to delete this brand?');">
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
        <div class="admin-empty-state">
            <div class="admin-empty-icon">
                <span class="material-symbols-rounded">category</span>
            </div>
            <h3 class="admin-empty-title">No brands found</h3>
            <p class="admin-empty-desc">No manufacturer brands matched your search parameters.</p>
        </div>
    <?php endif; ?>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
