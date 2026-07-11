<?php
$pageTitle = "Brands Management";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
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

<div class="panel-header">
    <div>
        <h1 class="panel-title">Brands</h1>
        <p class="panel-desc">Manage device manufacturers, edit logos, and add new brand partners.</p>
    </div>
    <a href="add.php" class="btn-pill btn-pill-primary">
        <span class="material-symbols-rounded">add</span>
        Add Brand
    </a>
</div>

<div class="panel-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search brands..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>

    <?php if (count($brands) > 0): ?>
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">Brand ID</th>
                        <th>Brand Logo</th>
                        <th>Brand Name</th>
                        <th style="width: 120px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($brands as $brand): ?>
                        <tr>
                            <td>#<?php echo sanitizeInput($brand['brand_id']); ?></td>
                            <td>
                                <?php if (!empty($brand['brand_logo_url'])): ?>
                                    <div style="width: 48px; height: 32px; display: flex; align-items: center; justify-content: center; background-color: #f1f3f4; border-radius: 4px; padding: 4px;">
                                        <img src="<?php echo $relativePrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>" alt="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                                    </div>
                                <?php else: ?>
                                    <span style="color: #c4c7c5;">No logo</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <span style="font-weight: 500;"><?php echo sanitizeInput($brand['brand_name']); ?></span>
                            </td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="edit.php?id=<?php echo $brand['brand_id']; ?>" class="btn-icon" title="Edit">
                                        <span class="material-symbols-rounded">edit</span>
                                    </a>
                                    <a href="delete.php?id=<?php echo $brand['brand_id']; ?>" class="btn-icon btn-delete" title="Delete" onclick="return confirm('Are you sure you want to delete this brand?');">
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
                <span class="material-symbols-rounded">category</span>
            </div>
            <h3 class="empty-title">No brands found</h3>
            <p class="empty-desc">No brands matched your search parameters.</p>
        </div>
    <?php endif; ?>
</div>

<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
