<?php
$pageTitle = "Home - The Mobile Store";
include __DIR__ . '/includes/header.php';

require_once dirname(__DIR__) . '/server/config/database.php';
$db = getDatabaseConnection();

try {
    // 1. Fetch Brands
    $brandsStmt = $db->query("SELECT * FROM brands ORDER BY brand_name ASC LIMIT 12");
    $brands = $brandsStmt->fetchAll();

    // 2. Fetch Featured Products (products with at least one variant)
    // We select the lowest price among variants and get the primary thumbnail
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

    // 3. Fetch Testimonials (approved high-rating reviews)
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

    // 4. Fetch user's wishlist if logged in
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

<main>
    <!-- Hero Banner Section -->
    <section class="hero">
        <div class="hero-container">
            <div class="hero-content">
                <span class="hero-badge">Google • Samsung • Apple</span>
                <h1 class="hero-title">Experience the future of <span class="brand-text">Mobile Tech</span></h1>
                <p class="hero-description">Discover the latest flagship smartphones and smartwatches. Up to 12 months no-cost EMI, free shipping, and expert support.</p>
                <div class="hero-actions">
                    <a href="products/index.php?category=phones" class="hero-btn hero-btn-primary">
                        Shop Phones
                        <span class="material-symbols-rounded">arrow_forward</span>
                    </a>
                    <a href="products/index.php?category=watches" class="hero-btn hero-btn-secondary">
                        Explore Watches
                    </a>
                </div>
            </div>
            <div class="hero-image-wrapper">
                <img src="<?php echo $relativePrefix; ?>assets/media/svg/hero.svg" alt="Flagship Devices" class="hero-image" onerror="this.src='https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80'">
            </div>
        </div>
    </section>

    <!-- Category Spotlight Grid -->
    <section class="home-section section-spotlight">
        <div class="section-container">
            <div class="spotlight-grid">
                <div class="spotlight-card phone-spotlight">
                    <div class="spotlight-info">
                        <h3>Flagship Phones</h3>
                        <p>Discover next-generation cameras and ultra-powerful processors.</p>
                        <a href="products/index.php?category=phones" class="spotlight-btn">
                            Shop Phones <span class="material-symbols-rounded">chevron_right</span>
                        </a>
                    </div>
                </div>

                <div class="spotlight-card accessories-spotlight">
                    <div class="spotlight-info">
                        <h3>Smart Wearables</h3>
                        <p>Keep track of your health, notifications, and workouts on the go.</p>
                        <a href="products/index.php?category=watches" class="spotlight-btn">
                            Shop Watches <span class="material-symbols-rounded">chevron_right</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Shop by Brand Section -->
    <?php if (count($brands) > 0): ?>
        <section class="home-section section-brands">
            <div class="section-container">
                <div class="section-header">
                    <h2 class="section-title">Shop by Brand</h2>
                    <p class="section-subtitle">Find your favorite mobile devices by manufacturer</p>
                </div>
                <div class="brands-grid">
                    <?php foreach ($brands as $brand): ?>
                        <a href="products/index.php?brand=<?php echo urlencode($brand['brand_name']); ?>" class="brand-card"
                            title="Shop <?php echo sanitizeInput($brand['brand_name']); ?>">
                            <?php if ($brand['brand_logo_url']): ?>
                                <img src="<?php echo $relativePrefix; ?>assets/media/logo/<?php echo sanitizeInput($brand['brand_logo_url']); ?>"
                                    alt="<?php echo sanitizeInput($brand['brand_name']); ?>" class="brand-logo-img">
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

    <!-- Featured Products Section -->
    <section class="home-section section-featured">
        <div class="section-container">
            <div class="section-header">
                <h2 class="section-title">Featured Products</h2>
                <p class="section-subtitle">Our top recommendations and latest arrivals</p>
            </div>

            <?php if (count($featuredProducts) > 0): ?>
                <div class="products-grid">
                    <?php foreach ($featuredProducts as $prod): ?>
                        <div class="product-item-card">
                            <a href="products/detail.php?id=<?php echo $prod['product_id']; ?>" class="product-link">
                                <div class="product-image-container">
                                    <?php 
                                    $isWishlisted = in_array($prod['product_id'], $wishlistIds); 
                                    ?>
                                    <button type="button" class="wishlist-card-btn <?php echo $isWishlisted ? 'active' : ''; ?>" data-product-id="<?php echo $prod['product_id']; ?>" title="Add to Wishlist">
                                        <span class="material-symbols-rounded">favorite</span>
                                    </button>
                                    <?php if ($prod['image_url']): ?>
                                        <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($prod['image_url']); ?>"
                                            alt="<?php echo sanitizeInput($prod['product_name']); ?>" class="product-card-img">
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
                                            <span class="rating-value"><?php echo $prod['avg_rating']; ?>
                                                (<?php echo $prod['review_count']; ?>)</span>
                                        <?php else: ?>
                                            <span class="rating-stars-empty">☆☆☆☆☆</span>
                                            <span class="rating-value">No reviews</span>
                                        <?php endif; ?>
                                    </div>

                                    <div class="product-price-row">
                                        <span class="price-from">From</span>
                                        <span
                                            class="price-amount">₹<?php echo number_format($prod['starting_price'], 2); ?></span>
                                    </div>
                                </div>
                            </a>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php else: ?>
                <div class="empty-products-state">
                    <span class="material-symbols-rounded"
                        style="font-size: 3rem; color: var(--text-secondary-color);">inventory</span>
                    <p>No featured products available at the moment. Please check back later!</p>
                </div>
            <?php endif; ?>
        </div>
    </section>

    <!-- Marketing / Trust Banner Section -->
    <section class="home-section section-trust">
        <div class="section-container">
            <div class="trust-grid">
                <div class="trust-item">
                    <span class="material-symbols-rounded trust-icon">local_shipping</span>
                    <h3>Free Shipping</h3>
                    <p>On all orders above ₹1,999. Fast delivery straight to your doorstep.</p>
                </div>
                <div class="trust-item">
                    <span class="material-symbols-rounded trust-icon">verified_user</span>
                    <h3>Official Warranty</h3>
                    <p>100% genuine products directly sourced with manufacturer warranty.</p>
                </div>
                <div class="trust-item">
                    <span class="material-symbols-rounded trust-icon">security</span>
                    <h3>Secure Checkout</h3>
                    <p>Safe and encrypted payments with major cards and UPI options.</p>
                </div>
            </div>
        </div>
    </section>

    <!-- Customer Reviews / Testimonials Section -->
    <?php if (count($reviews) > 0): ?>
        <section class="home-section section-testimonials">
            <div class="section-container">
                <div class="section-header">
                    <h2 class="section-title">What Our Customers Say</h2>
                    <p class="section-subtitle">Real feedback from verified purchasers</p>
                </div>
                <div class="testimonials-grid">
                    <?php foreach ($reviews as $rev): ?>
                        <div class="testimonial-card">
                            <div class="testimonial-rating">
                                <?php for ($i = 1; $i <= 5; $i++): ?>
                                    <?php echo $i <= $rev['rating'] ? '★' : '☆'; ?>
                                <?php endfor; ?>
                            </div>
                            <p class="testimonial-comment">
                                "<?php echo sanitizeInput(substr($rev['comment'], 0, 160)); ?><?php echo strlen($rev['comment']) > 160 ? '...' : ''; ?>"
                            </p>
                            <div class="testimonial-author">
                                <span class="author-name"><?php echo sanitizeInput($rev['full_name']); ?></span>
                                <span class="author-product">purchased
                                    <strong><?php echo sanitizeInput($rev['product_name']); ?></strong></span>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>
    <?php endif; ?>

    <!-- FAQ Section -->
    <section class="home-section section-faq">
        <div class="section-container">
            <div class="section-header">
                <h2 class="section-title">Frequently Asked Questions</h2>
                <p class="section-subtitle">Everything you need to know about our services and policies</p>
            </div>
            <div class="faq-accordion">
                <div class="faq-item">
                    <button class="faq-question">
                        <span>Are the products genuine and brand new?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Yes, absolutely. We source all our mobile phones, watches, and accessories directly from the official brand manufacturers. Every purchase is shipped in its original brand box with standard manufacturer warranty seals intact.</p>
                    </div>
                </div>

                <div class="faq-item">
                    <button class="faq-question">
                        <span>What is your delivery timeframe?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>We process all orders within 24 hours. Standard shipping takes 3-5 business days depending on your location, while express delivery options are available for major metropolitan areas during checkout.</p>
                    </div>
                </div>

                <div class="faq-item">
                    <button class="faq-question">
                        <span>Do you offer return or exchange options?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Yes, we offer a hassle-free 7-day replacement policy for manufacturing defects or shipping damage. Please ensure the product remains in its original packaging with all accessories and tag attachments intact.</p>
                    </div>
                </div>

                <div class="faq-item">
                    <button class="faq-question">
                        <span>Can I buy items using monthly installment plans (EMI)?</span>
                        <span class="material-symbols-rounded icon-toggle">expand_more</span>
                    </button>
                    <div class="faq-answer">
                        <p>Yes! We partner with leading financial institutions and credit cards to offer convenient EMI options, including 3, 6, and 12-month no-cost EMI schemes on select models during checkout.</p>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Newsletter Subscription Section -->
    <section class="section-newsletter">
        <div class="newsletter-container">
            <h2 class="newsletter-title">Subscribe to our newsletter</h2>
            <p class="newsletter-desc">Get updates on new product launches, exclusive deals, and upcoming sales events.
            </p>
            <form class="newsletter-form"
                onsubmit="event.preventDefault(); alert('Thank you for subscribing!'); this.reset();">
                <input type="email" placeholder="Enter your email address" required class="newsletter-input">
                <button type="submit" class="newsletter-btn">Subscribe</button>
            </form>
        </div>
    </section>
</main>

<?php include __DIR__ . '/includes/footer.php'; ?>