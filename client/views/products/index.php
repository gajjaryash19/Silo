<?php
$pageTitle = "Products Catalog - The Mobile Store";
include dirname(dirname(__DIR__)) . '/includes/header.php';
require_once dirname(dirname(dirname(__DIR__))) . '/server/config/database.php';
$db = getDatabaseConnection();
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
$brandFilter = isset($_GET['brand']) ? trim($_GET['brand']) : '';
$categoryKey = isset($_GET['category']) ? trim($_GET['category']) : '';
$categoryFilter = '';
if ($categoryKey === 'phones') {
    $categoryFilter = 'Smart Phones';
} elseif ($categoryKey === 'watches') {
    $categoryFilter = 'Accessories';
} elseif ($categoryKey !== '') {
    $categoryFilter = $categoryKey;
}
try {
    $brandsStmt = $db->query("SELECT * FROM brands ORDER BY brand_name ASC");
    $brands = $brandsStmt->fetchAll();
    $categoriesStmt = $db->query("SELECT * FROM categories ORDER BY category_name ASC");
    $categories = $categoriesStmt->fetchAll();
    $query = "
        SELECT p.product_id, p.product_name, b.brand_name, c.category_name,
               MIN(pv.price) as starting_price,
               (SELECT image_url FROM product_color_images pci
                WHERE pci.product_id = p.product_id
                ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) as image_url,
               (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.product_id AND r.status = 'approved') as avg_rating,
               (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.product_id AND r.status = 'approved') as review_count
        FROM products p
        INNER JOIN product_variants pv ON p.product_id = pv.product_id
        LEFT JOIN brands b ON p.brand_id = b.brand_id
        LEFT JOIN categories c ON p.category_id = c.category_id
        WHERE 1=1
    ";
    $params = [];
    if ($search !== '') {
        $query .= " AND (p.product_name LIKE :search1 OR p.description LIKE :search2 OR b.brand_name LIKE :search3)";
        $params['search1'] = "%$search%";
        $params['search2'] = "%$search%";
        $params['search3'] = "%$search%";
    }
    if ($brandFilter !== '') {
        $query .= " AND b.brand_name = :brand";
        $params['brand'] = $brandFilter;
    }
    if ($categoryFilter !== '') {
        $query .= " AND c.category_name = :category";
        $params['category'] = $categoryFilter;
    }
    $query .= " GROUP BY p.product_id ORDER BY p.created_at DESC";
    $productStmt = $db->prepare($query);
    $productStmt->execute($params);
    $products = $productStmt->fetchAll();
    $wishlistIds = [];
    if (isset($_SESSION['user_id'])) {
        $wishStmt = $db->prepare("SELECT product_id FROM wishlist WHERE user_id = :user_id");
        $wishStmt->execute(['user_id' => $_SESSION['user_id']]);
        $wishlistIds = $wishStmt->fetchAll(PDO::FETCH_COLUMN);
    }
} catch (PDOException $e) {
    error_log("Catalog query error: " . $e->getMessage());
    $brands = [];
    $categories = [];
    $products = [];
}
?>
<link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/pages/products.css">
<main class="catalog-container">
    <div class="catalog-layout">
        <aside class="catalog-filters">
            <div class="filter-header">
                <span class="material-symbols-rounded">filter_alt</span>
                <h3>Filters</h3>
            </div>
            <div class="filter-group">
                <h4>Categories</h4>
                <div class="filter-options">
                    <a href="index.php<?php echo $search ? '?search='.urlencode($search) : ''; ?>" class="filter-link <?php echo $categoryKey === '' ? 'active' : ''; ?>">
                        All Categories
                    </a>
                    <?php foreach ($categories as $cat): ?>
                        <?php
                        $key = ($cat['category_name'] === 'Smart Phones') ? 'phones' : (($cat['category_name'] === 'Accessories') ? 'watches' : $cat['category_name']);
                        $active = ($categoryFilter === $cat['category_name']);
                        $url = "index.php?category=" . urlencode($key);
                        if ($search) $url .= "&search=" . urlencode($search);
                        if ($brandFilter) $url .= "&brand=" . urlencode($brandFilter);
                        ?>
                        <a href="<?php echo $url; ?>" class="filter-link <?php echo $active ? 'active' : ''; ?>">
                            <?php echo sanitizeInput($cat['category_name']); ?>
                        </a>
                    <?php endforeach; ?>
                </div>
            </div>
            <div class="filter-group">
                <h4>Brands</h4>
                <div class="filter-options">
                    <a href="index.php<?php echo $categoryKey ? '?category='.urlencode($categoryKey) : ''; ?>" class="filter-link <?php echo $brandFilter === '' ? 'active' : ''; ?>">
                        All Brands
                    </a>
                    <?php foreach ($brands as $brand): ?>
                        <?php
                        $active = ($brandFilter === $brand['brand_name']);
                        $url = "index.php?brand=" . urlencode($brand['brand_name']);
                        if ($categoryKey) $url .= "&category=" . urlencode($categoryKey);
                        if ($search) $url .= "&search=" . urlencode($search);
                        ?>
                        <a href="<?php echo $url; ?>" class="filter-link <?php echo $active ? 'active' : ''; ?>">
                            <?php echo sanitizeInput($brand['brand_name']); ?>
                        </a>
                    <?php endforeach; ?>
                </div>
            </div>
            <?php if ($search || $brandFilter || $categoryFilter): ?>
                <a href="index.php" class="clear-filters-btn">
                    <span class="material-symbols-rounded">close</span> Clear All Filters
                </a>
            <?php endif; ?>
        </aside>
        <section class="catalog-results">
            <div class="catalog-results-header">
                <h2>
                    <?php
                    if ($search !== '') {
                        echo "Search results for \"" . sanitizeInput($search) . "\"";
                    } elseif ($brandFilter !== '') {
                        echo sanitizeInput($brandFilter) . " Devices";
                    } elseif ($categoryFilter !== '') {
                        echo sanitizeInput($categoryFilter);
                    } else {
                        echo "All Products";
                    }
                    ?>
                </h2>
                <span class="results-count"><?php echo count($products); ?> items found</span>
            </div>
            <?php if (count($products) > 0): ?>
                <div class="products-grid">
                    <?php foreach ($products as $prod): ?>
                        <?php include dirname(__DIR__, 2) . '/includes/product-card.php'; ?>
                    <?php endforeach; ?>
                </div>
            <?php else: ?>
                <div class="no-results-state">
                    <span class="material-symbols-rounded" style="font-size: 4rem; color: var(--text-secondary-color); margin-bottom: 1rem;">search_off</span>
                    <h3>No products found</h3>
                    <p>Try adjusting your search query or filters to find what you are looking for.</p>
                    <a href="index.php" class="hero-btn hero-btn-primary" style="margin-top: 1.5rem;">Browse All Products</a>
                </div>
            <?php endif; ?>
        </section>
    </div>
</main>
<?php include dirname(dirname(__DIR__)) . '/includes/footer.php'; ?>
