<?php
$pageTitle = "Edit Brand";
$pageName = "Brands";
include dirname(__DIR__) . '/includes/admin-header.php';

require_once dirname(__DIR__, 3) . '/server/config/database.php';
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

<div class="panel-header" style="margin-bottom: 2rem;">
    <div>
        <h1 class="panel-title">Edit Brand</h1>
        <p class="panel-desc">Modify settings or replace logo for <?php echo sanitizeInput($brand['brand_name']); ?>.</p>
    </div>
</div>

<div class="panel-card" style="max-width: 600px;">
    <div id="alert-container"></div>

    <form action="<?php echo $relativePrefix; ?>api/admin/brands.php" method="POST" class="crud-form" data-redirect="index.php" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
        <input type="hidden" name="action" value="edit">
        <input type="hidden" name="brand_id" value="<?php echo $brand['brand_id']; ?>">

        <div class="form-group" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="brand_name" style="font-weight: 500; font-size: 0.95rem;">Brand Name</label>
            <input type="text" id="brand_name" name="brand_name" class="admin-search-input" value="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-width: none;" required>
        </div>

        <?php if (!empty($brand['brand_logo_url'])): ?>
            <div style="margin-bottom: 1.5rem;">
                <label style="font-weight: 500; font-size: 0.95rem; display: block; margin-bottom: 0.5rem;">Current Logo</label>
                <div style="width: 120px; height: 80px; display: flex; align-items: center; justify-content: center; background-color: #f1f3f4; border-radius: 8px; padding: 10px;">
                    <img src="<?php echo $relativePrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>" alt="<?php echo sanitizeInput($brand['brand_name']); ?>" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                </div>
            </div>
        <?php endif; ?>

        <div class="form-group" style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 0.5rem;">
            <label for="brand_logo" style="font-weight: 500; font-size: 0.95rem;">Replace Logo Image (Optional)</label>
            <input type="file" id="brand_logo" name="brand_logo" accept="image/*" class="admin-search-input" style="max-width: none; padding: 0.5rem 1rem;">
            <small style="color: var(--text-secondary-color); font-size: 0.8rem;">Leave blank to retain current logo. Upload JPG, PNG, or WEBP, max 5MB.</small>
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
