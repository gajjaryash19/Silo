<?php
$pageTitle = "Home - The Mobile Store";
include __DIR__ . '/includes/header.php';
require_once dirname(__DIR__) . '/server/config/database.php';
$db = getDatabaseConnection();
try {
    $brandsStmt = $db->query("SELECT * FROM brands ORDER BY brand_name ASC LIMIT 12");
    $brands = $brandsStmt->fetchAll();
    $featuredStmt = $db->query("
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
        GROUP BY p.product_id
        ORDER BY p.created_at DESC
        LIMIT 8
    ");
    $featuredProducts = $featuredStmt->fetchAll();
    $reviewStmt = $db->query("
        SELECT r.comment, r.rating, u.full_name, p.product_name
        FROM reviews r
        INNER JOIN users u ON r.user_id = u.id
        INNER JOIN products p ON r.product_id = p.product_id
        WHERE r.status = 'approved' AND r.rating >= 4
        ORDER BY r.created_at DESC
        LIMIT 3
    ");
    $reviews = $reviewStmt->fetchAll();
    $wishlistIds = [];
    if (isset($_SESSION['user_id'])) {
        $wishStmt = $db->prepare("SELECT product_id FROM wishlist WHERE user_id = :user_id");
        $wishStmt->execute(['user_id' => $_SESSION['user_id']]);
        $wishlistIds = $wishStmt->fetchAll(PDO::FETCH_COLUMN);
    }
} catch (PDOException $e) {
    error_log("Homepage data loading error: " . $e->getMessage());
    $brands = [];
    $featuredProducts = [];
    $reviews = [];
}
?>
<main id="main-content">
    <section class="hero">
        <div class="hero-container">
            <div class="hero-content">
                <div class="hero-badge-wrapper">
                    <span>Google &middot; Samsung &middot; Apple</span>
                </div>
                <h1 class="hero-title">Experience the future of <span class="brand-text">Mobile Tech</span></h1>
                <p class="hero-description">Discover next-generation flagship smartphones, smartwatches, and premium
                    accessories. Enjoy up to 12 months no-cost EMI, free express delivery, and official warranty.</p>
                <div class="hero-actions">
                    <a href="views/products/index.php?category=phones" class="hero-btn hero-btn-primary">
                        Shop Flagships
                        <span class="material-symbols-rounded">arrow_forward</span>
                    </a>
                    <a href="views/products/index.php?category=watches" class="hero-btn hero-btn-secondary">
                        Explore Accessories
                    </a>
                </div>
                <div class="hero-highlights">
                    <div class="highlight-pill">
                        <span class="material-symbols-rounded">local_shipping</span>
                        <span>Free Express Shipping</span>
                    </div>
                    <div class="highlight-pill">
                        <span class="material-symbols-rounded">verified</span>
                        <span>Official Brand Warranty</span>
                    </div>
                    <div class="highlight-pill">
                        <span class="material-symbols-rounded">credit_card</span>
                        <span>No-Cost EMI Options</span>
                    </div>
                </div>
            </div>
            <div class="hero-image-wrapper">
                <div class="hero-image-backdrop"></div>
                <img src="<?php echo $relativePrefix; ?>assets/media/svg/hero.svg?v=2" alt="Flagship Devices"
                    class="hero-image">
            </div>
        </div>
    </section>
    <section class="home-section section-spotlight">
        <div class="section-container">
            <div class="section-header">
                <span class="section-tag">EXPLORE CATEGORIES</span>
                <h2 class="section-title">Shop by Category</h2>
                <p class="section-subtitle">Find the perfect device tailored to your lifestyle and needs</p>
            </div>
            <div class="categories-grid">
                <a href="views/products/index.php?category=phones" class="category-card">
                    <div class="category-icon-wrapper">
                        <span class="material-symbols-rounded">smartphone</span>
                    </div>
                    <div class="category-info">
                        <h3>Smartphones</h3>
                        <p>Next-generation camera systems and lightning-fast processors.</p>
                    </div>
                    <span class="category-link-btn">
                        Browse Phones <span class="material-symbols-rounded">arrow_forward</span>
                    </span>
                </a>
                <a href="views/products/index.php?category=watches" class="category-card">
                    <div class="category-icon-wrapper">
                        <span class="material-symbols-rounded">watch</span>
                    </div>
                    <div class="category-info">
                        <h3>Smart Wearables</h3>
                        <p>Track your health, workouts, and stay connected seamlessly.</p>
                    </div>
                    <span class="category-link-btn">
                        Browse Watches <span class="material-symbols-rounded">arrow_forward</span>
                    </span>
                </a>
                <a href="views/products/index.php" class="category-card">
                    <div class="category-icon-wrapper">
                        <span class="material-symbols-rounded">grid_view</span>
                    </div>
                    <div class="category-info">
                        <h3>All Accessories</h3>
                        <p>Ultra-fast chargers, magnetic stands, and protective cases.</p>
                    </div>
                    <span class="category-link-btn">
                        Explore All <span class="material-symbols-rounded">arrow_forward</span>
                    </span>
                </a>
            </div>
        </div>
    </section>
    <?php if (count($brands) > 0): ?>
        <section class="home-section section-brands">
            <div class="section-container">
                <div class="section-header">
                    <span class="section-tag">TOP MANUFACTURERS</span>
                    <h2 class="section-title">Shop by Brand</h2>
                    <p class="section-subtitle">Discover smartphones and accessories from world-leading brands</p>
                </div>
                <div class="brands-grid">
                    <?php foreach ($brands as $brand): ?>
                        <a href="views/products/index.php?brand=<?php echo urlencode($brand['brand_name']); ?>"
                            class="brand-card" title="Shop <?php echo sanitizeInput($brand['brand_name']); ?>">
                            <?php if ($brand['brand_logo_url']): ?>
                                <img src="<?php echo $relativePrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>"
                                    alt="<?php echo sanitizeInput($brand['brand_name']); ?>" class="brand-logo-img" loading="lazy"
                                    decoding="async">
                            <?php else: ?>
                                <span
                                    class="brand-logo-fallback"><?php echo substr(sanitizeInput($brand['brand_name']), 0, 1); ?></span>
                            <?php endif; ?>
                            <span class="brand-name-text"><?php echo sanitizeInput($brand['brand_name']); ?></span>
                        </a>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>
    <?php endif; ?>
    <section class="home-section section-featured">
        <div class="section-container">
            <div class="section-header-flex">
                <div>
                    <span class="section-tag">CURATED SELECTION</span>
                    <h2 class="section-title" style="margin-bottom: 0.25rem;">Featured Products</h2>
                    <p class="section-subtitle" style="margin: 0;">Our top recommendations and latest arrival flagships
                    </p>
                </div>
                <a href="views/products/index.php" class="view-all-link">
                    View All Products <span class="material-symbols-rounded">arrow_forward</span>
                </a>
            </div>
            <?php if (count($featuredProducts) > 0): ?>
                <div class="products-grid">
                    <?php foreach ($featuredProducts as $prod): ?>
                        <div class="product-item-card">
                            <?php $isWishlisted = in_array($prod['product_id'], $wishlistIds); ?>
                            <button type="button" class="wishlist-card-btn <?php echo $isWishlisted ? 'active' : ''; ?>"
                                data-product-id="<?php echo $prod['product_id']; ?>" title="Add to Wishlist"
                                aria-label="Add to Wishlist">
                                <span class="material-symbols-rounded">favorite</span>
                            </button>
                            <a href="views/products/detail.php?id=<?php echo $prod['product_id']; ?>" class="product-link">
                                <div class="product-image-container">
                                    <?php if ($prod['image_url']): ?>
                                        <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($prod['image_url']); ?>"
                                            alt="<?php echo sanitizeInput($prod['product_name']); ?>" class="product-card-img"
                                            loading="lazy" decoding="async">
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
                                                    echo $i <= $stars ? 'â˜…' : 'â˜†';
                                                }
                                                ?>
                                            </span>
                                            <span class="rating-value"><?php echo $prod['avg_rating']; ?>
                                                (<?php echo $prod['review_count']; ?>)</span>
                                        <?php else: ?>
                                            <span class="rating-stars-empty">â˜†â˜†â˜†â˜†â˜†</span>
                                            <span class="rating-value">No reviews yet</span>
                                        <?php endif; ?>
                                    </div>
                                    <div class="product-price-row">
                                        <div class="price-label-group">
                                            <span class="price-from">From</span>
                                            <span
                                                class="price-amount">â‚¹<?php echo number_format($prod['starting_price'], 2); ?></span>
                                        </div>
                                        <div class="product-action-icon">
                                            <span class="material-symbols-rounded">arrow_forward</span>
                                        </div>
                                    </div>
                                </div>
                            </a>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php else: ?>
                <div class="empty-products-state">
                    <span class="material-symbols-rounded"
                        style="font-size: 3rem; color: var(--text-secondary-color); margin-bottom: 0.5rem;">inventory_2</span>
                    <p>No featured products available at the moment. Please check back later!</p>
                </div>
            <?php endif; ?>
        </div>
    </section>
    <section class="section-promo-banner">
        <div class="section-container">
            <div class="promo-card">
                <div class="promo-content">
                    <span class="promo-badge">SPECIAL PROMOTION</span>
                    <h2 class="promo-title">Upgrade to Next-Gen Mobile Technology</h2>
                    <p class="promo-desc">Trade in your eligible smartphone and unlock instant exchange discounts up to
                        â‚¹15,000 plus no-cost EMI on flagship devices.</p>
                    <div class="promo-features">
                        <div class="promo-feature-item">
                            <span class="material-symbols-rounded">check_circle</span>
                            <span>Up to 12 Months No-Cost EMI</span>
                        </div>
                        <div class="promo-feature-item">
                            <span class="material-symbols-rounded">check_circle</span>
                            <span>Instant Bank Cashback</span>
                        </div>
                    </div>
                    <a href="views/products/index.php" class="promo-btn">
                        Explore Flagships
                        <span class="material-symbols-rounded">arrow_forward</span>
                    </a>
                </div>
                <div class="promo-image-wrapper">
                    <img src="<?php echo $relativePrefix; ?>assets/media/svg/hero.svg?v=2" alt="Promotional Flagship">
                </div>
            </div>
        </div>
    </section>
    <section class="home-section section-trust">
        <div class="section-container">
            <div class="section-header">
                <span class="section-tag">WHY CHOOSE US</span>
                <h2 class="section-title">The Mobile Store Promise</h2>
                <p class="section-subtitle">We deliver an uncompromised mobile buying experience backed by official
                    support</p>
            </div>
            <div class="trust-grid">
                <div class="trust-item">
                    <div class="trust-icon-wrapper">
                        <span class="material-symbols-rounded">local_shipping</span>
                    </div>
                    <h3>Free Express Shipping</h3>
                    <p>Free, insured shipping on all orders above â‚¹1,999 delivered straight to your doorstep.</p>
                </div>
                <div class="trust-item">
                    <div class="trust-icon-wrapper">
                        <span class="material-symbols-rounded">verified_user</span>
                    </div>
                    <h3>100% Genuine Guarantee</h3>
                    <p>Directly sourced from authorized brand manufacturers with official seal intact.</p>
                </div>
                <div class="trust-item">
                    <div class="trust-icon-wrapper">
                        <span class="material-symbols-rounded">sync</span>
                    </div>
                    <h3>7-Day Easy Replacement</h3>
                    <p>Hassle-free 7-day replacement policy for manufacturing defects or damage.</p>
                </div>
                <div class="trust-item">
                    <div class="trust-icon-wrapper">
                        <span class="material-symbols-rounded">credit_card</span>
                    </div>
                    <h3>Flexible Payment Plans</h3>
                    <p>Convenient EMI schemes, credit card cashback, UPI, and secure payment options.</p>
                </div>
            </div>
        </div>
    </section>
    <?php if (count($reviews) > 0): ?>
        <section class="home-section section-testimonials">
            <div class="section-container">
                <div class="section-header">
                    <span class="section-tag">CUSTOMER REVIEWS</span>
                    <h2 class="section-title">What Our Customers Say</h2>
                    <p class="section-subtitle">Real experiences and feedback from verified purchasers</p>
                </div>
                <div class="testimonials-grid">
                    <?php foreach ($reviews as $rev): ?>
                        <div class="testimonial-card">
                            <div>
                                <div class="testimonial-header-row">
                                    <div class="testimonial-rating">
                                        <?php for ($i = 1; $i <= 5; $i++): ?>
                                            <?php echo $i <= $rev['rating'] ? 'â˜…' : 'â˜†'; ?>
                                        <?php endfor; ?>
                                    </div>
                                    <span class="verified-badge">
                                        <span class="material-symbols-rounded">verified</span> Verified
                                    </span>
                                </div>
                                <p class="testimonial-comment">
                                    "<?php echo sanitizeInput(substr($rev['comment'], 0, 160)); ?><?php echo strlen($rev['comment']) > 160 ? '...' : ''; ?>"
                                </p>
                            </div>
                            <div class="testimonial-author">
                                <div class="author-avatar">
                                    <?php echo strtoupper(substr(sanitizeInput($rev['full_name']), 0, 1)); ?>
                                </div>
                                <div class="author-details">
                                    <span class="author-name"><?php echo sanitizeInput($rev['full_name']); ?></span>
                                    <span class="author-product">Purchased
                                        <strong><?php echo sanitizeInput($rev['product_name']); ?></strong></span>
                                </div>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>
    <?php endif; ?>
    <section class="home-section section-faq">
        <div class="section-container">
            <div class="section-header">
                <span class="section-tag">GOT QUESTIONS?</span>
                <h2 class="section-title">Frequently Asked Questions</h2>
                <p class="section-subtitle">Everything you need to know about our products, delivery, and warranty
                    policies</p>
            </div>
            <div class="faq-accordion">
                <div class="faq-item">
                    <button class="faq-question" type="button" aria-expanded="false">
                        <span>Are all products 100% genuine with official warranty?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Yes, absolutely. We source all smartphones, smartwatches, and accessories directly from
                            authorized manufacturers. Every item is delivered brand new in original sealed packaging
                            with full manufacturer warranty coverage.</p>
                    </div>
                </div>
                <div class="faq-item">
                    <button class="faq-question" type="button" aria-expanded="false">
                        <span>What is your delivery timeframe?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Orders are dispatched within 24 hours. Express shipping typically takes 2-4 business days
                            depending on your location, with tracking details sent automatically via email.</p>
                    </div>
                </div>
                <div class="faq-item">
                    <button class="faq-question" type="button" aria-expanded="false">
                        <span>How does the 7-day replacement policy work?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>If your device arrives damaged or has a manufacturing fault within 7 days of delivery,
                            contact our support team. We will arrange a free door-step return pick-up and issue an
                            immediate replacement.</p>
                    </div>
                </div>
                <div class="faq-item">
                    <button class="faq-question" type="button" aria-expanded="false">
                        <span>Do you support No-Cost EMI payment options?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Yes! We support 3, 6, 9, and 12-month No-Cost EMI options on major credit cards and partner
                            financial services during checkout.</p>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <section class="section-newsletter">
        <div class="newsletter-container">
            <span class="newsletter-badge">STAY UPDATED</span>
            <h2 class="newsletter-title">Subscribe to Exclusive Mobile Deals</h2>
            <p class="newsletter-desc">Be the first to hear about flagship product launches, price drops, and
                member-only discounts.</p>
            <form class="newsletter-form" id="newsletter-form">
                <input type="email" placeholder="Enter your email address" required class="newsletter-input"
                    aria-label="Email address for newsletter">
                <button type="submit" class="newsletter-btn">Subscribe</button>
            </form>
            <div id="newsletter-feedback" class="newsletter-feedback" aria-live="polite" role="status"></div>
        </div>
    </section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>