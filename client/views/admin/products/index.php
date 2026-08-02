<?php
$pageTitle = "Products Management";
$pageName = "Products";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
try {
    if ($search !== '') {
        $stmt = $db->prepare("
            SELECT p.*, b.brand_name, c.category_name
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_name LIKE :search1
               OR b.brand_name LIKE :search2
               OR c.category_name LIKE :search3
            ORDER BY p.created_at DESC
        ");
        $stmt->execute([
            'search1' => "%$search%",
            'search2' => "%$search%",
            'search3' => "%$search%"
        ]);
    } else {
        $stmt = $db->query("
            SELECT p.*, b.brand_name, c.category_name
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.brand_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            ORDER BY p.created_at DESC
        ");
    }
    $products = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Products query error: " . $e->getMessage());
    $products = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Products</h1>
        <p class="admin-page-desc">Manage, create, and edit catalog products, specifications, and inventory items.</p>
    </div>
    <a href="add.php" class="admin-btn admin-btn-primary">
        <span class="material-symbols-rounded">add</span>
        Add Product
    </a>
</div>
<div class="admin-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search products, brand, or category..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>
    <?php if (count($products) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">ID</th>
                        <th>Product Name</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Status Tag</th>
                        <th>Created Date</th>
                        <th style="width: 120px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($products as $prod): ?>
                        <tr>
                            <td><strong>
                            <td>
                                <strong style="font-weight: 500;"><?php echo sanitizeInput($prod['product_name']); ?></strong>
                            </td>
                            <td><?php echo sanitizeInput($prod['brand_name'] ?: 'â€”'); ?></td>
                            <td><?php echo sanitizeInput($prod['category_name'] ?: 'â€”'); ?></td>
                            <td>
                                <?php
                                $status = strtolower($prod['status']);
                                if ($status === 'hot' || $status === 'trending') {
                                    echo '<span class="admin-badge admin-badge-danger">' . sanitizeInput($prod['status']) . '</span>';
                                } elseif ($status === 'new') {
                                    echo '<span class="admin-badge admin-badge-success">New</span>';
                                } else {
                                    echo '<span class="admin-badge admin-badge-info">Active</span>';
                                }
                                ?>
                            </td>
                            <td><?php echo date('M d, Y', strtotime($prod['created_at'])); ?></td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="edit.php?id=<?php echo $prod['product_id']; ?>" class="btn-icon" title="Edit Product & Variants">
                                        <span class="material-symbols-rounded">edit</span>
                                    </a>
                                    <a href="delete.php?id=<?php echo $prod['product_id']; ?>" class="btn-icon btn-delete" title="Delete Product" onclick="return confirm('Are you sure you want to delete this product? This will delete all associated variants.');">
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
                <span class="material-symbols-rounded">inventory_2</span>
            </div>
            <h3 class="admin-empty-title">No products found</h3>
            <p class="admin-empty-desc">Your product catalog is empty or no products matched your search parameter.</p>
            <a href="add.php" class="admin-btn admin-btn-primary" style="margin-top: 0.5rem;">
                <span class="material-symbols-rounded">add</span>
                Add First Product
            </a>
        </div>
    <?php endif; ?>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
