<?php
$pageTitle = "Products Catalog - The Mobile Store";
include dirname(__DIR__) . '/includes/header.php';

require_once dirname(dirname(__DIR__)) . '/server/config/database.php';
$db = getDatabaseConnection();

// Get filter inputs
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
$brandFilter = isset($_GET['brand']) ? trim($_GET['brand']) : '';
$categoryKey = isset($_GET['category']) ? trim($_GET['category']) : '';

// Map header category keys to database category names
$categoryFilter = '';
if ($categoryKey === 'phones') {
    $categoryFilter = 'Smart Phones';
} elseif ($categoryKey === 'watches') {
    $categoryFilter = 'Accessories';
} elseif ($categoryKey !== '') {
    $categoryFilter = $categoryKey;
}

try {
    // 1. Fetch all Brands for filter sidebar
    $brandsStmt = $db->query("SELECT * FROM brands ORDER BY brand_name ASC");
    $brands = $brandsStmt->fetchAll();

    // 2. Fetch all Categories for filter sidebar
    $categoriesStmt = $db->query("SELECT * FROM categories ORDER BY category_name ASC");
    $categories = $categoriesStmt->fetchAll();

    // 3. Build dynamic SQL for products query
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

    // 4. Fetch user's wishlist if logged in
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

<!-- Include Catalog Stylesheet -->
<link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/pages/products.css">

<main class="catalog-container">
    <div class="catalog-layout">
        <!-- Sidebar Filters -->
        <aside class="catalog-filters">
            <div class="filter-header">
                <span class="material-symbols-rounded">filter_alt</span>
                <h3>Filters</h3>
            </div>
            
            <!-- Category Filter Group -->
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
                        
                        // Keep search term in query if present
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

            <!-- Brand Filter Group -->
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

        <!-- Product Grid List -->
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
                        <div class="product-item-card">
                            <a href="detail.php?id=<?php echo $prod['product_id']; ?>" class="product-link">
                                <div class="product-image-container">
                                    <?php 
                                    $isWishlisted = in_array($prod['product_id'], $wishlistIds); 
                                    ?>
                                    <button type="button" class="wishlist-card-btn <?php echo $isWishlisted ? 'active' : ''; ?>" data-product-id="<?php echo $prod['product_id']; ?>" title="Add to Wishlist">
                                        <span class="material-symbols-rounded">favorite</span>
                                    </button>
                                    <?php if ($prod['image_url']): ?>
                                        <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($prod['image_url']); ?>" alt="<?php echo sanitizeInput($prod['product_name']); ?>" class="product-card-img">
                                    <?php else: ?>
                                        <div class="product-card-img-placeholder">
                                            <span class="material-symbols-rounded">smartphone</span>
                                        </div>
                                    <?php endif; ?>
                                </div>
                                <div class="product-info">
                                    <span class="product-brand-tag"><?php echo sanitizeInput($prod['brand_name']); ?></span>
                                    <h3 class="product-title"><?php echo sanitizeInput($prod['product_name']); ?></h3>
                                    
                                    <div class="product-rating-row">
                                        <?php if ($prod['review_count'] > 0): ?>
                                            <span class="rating-stars">
                                                <?php
                                                $stars = round($prod['avg_rating']);
                                                for ($i = 1; $i <= 5; $i++) {
                                                    echo $i <= $stars ? '★' : '☆';
                                                }
                                                ?>
                                            </span>
                                            <span class="rating-value"><?php echo $prod['avg_rating']; ?> (<?php echo $prod['review_count']; ?>)</span>
                                        <?php else: ?>
                                            <span class="rating-stars-empty">☆☆☆☆☆</span>
                                            <span class="rating-value">No reviews</span>
                                        <?php endif; ?>
                                    </div>
                                    
                                    <div class="product-price-row">
                                        <span class="price-from">From</span>
                                        <span class="price-amount">₹<?php echo number_format($prod['starting_price'], 2); ?></span>
                                    </div>
                                </div>
                            </a>
                        </div>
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

<?php include dirname(__DIR__) . '/includes/footer.php'; ?>
