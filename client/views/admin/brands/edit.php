<?php
$pageTitle = "Edit Brand";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$brandId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($brandId <= 0) {
    header("Location: index.php");
    exit;
}
try {
    $stmt = $db->prepare("SELECT * FROM brands WHERE brand_id = :brand_id");
    $stmt->execute(['brand_id' => $brandId]);
    $brand = $stmt->fetch();
    if (!$brand) {
        header("Location: index.php");
        exit;
    }
} catch (PDOException $e) {
    error_log("Load brand edit details DB error: " . $e->getMessage());
    header("Location: index.php");
    exit;
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Edit Brand</h1>
        <p class="admin-page-desc">Modify settings or replace logo for <strong><?php echo sanitizeInput($brand['brand_name']); ?></strong>.</p>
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
        <input type="hidden" name="action" value="edit">
        <input type="hidden" name="brand_id" value="<?php echo $brand['brand_id']; ?>">
        <div class="admin-form-group">
            <label for="brand_name" class="admin-label">Brand Name <span style="color: #c5221f;">*</span></label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">copyright</span>
                <input type="text" id="brand_name" name="brand_name" class="admin-search-input" value="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-width: none;" required>
            </div>
        </div>
        <?php if (!empty($brand['brand_logo_url'])): ?>
            <div class="admin-form-group">
                <label class="admin-label">Current Logo</label>
                <div style="width: 120px; height: 70px; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; border: 1px solid rgba(0,0,0,0.08); border-radius: 12px; padding: 8px;">
                    <img src="<?php echo $clientPrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>" alt="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                </div>
            </div>
        <?php endif; ?>
        <div class="admin-form-group" style="margin-bottom: 2rem;">
            <label for="brand_logo" class="admin-label">Replace Logo Image (Optional)</label>
            <div class="admin-input-wrapper">
                <span class="material-symbols-rounded admin-input-icon">image</span>
                <input type="file" id="brand_logo" name="brand_logo" class="admin-search-input" accept="image/*" style="max-width: none;">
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
