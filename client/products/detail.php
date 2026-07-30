<?php
$pageTitle = "Product Details - The Mobile Store";
include dirname(__DIR__) . '/includes/header.php';

require_once dirname(dirname(__DIR__)) . '/server/config/database.php';
$db = getDatabaseConnection();

$productId = isset($_GET['id']) ? (int) $_GET['id'] : 0;

if ($productId <= 0) {
    header("Location: index.php");
    exit;
}

try {
    
    $prodStmt = $db->prepare("
        SELECT p.*, b.brand_name, c.category_name 
        FROM products p 
        LEFT JOIN brands b ON p.brand_id = b.brand_id 
        LEFT JOIN categories c ON p.category_id = c.category_id 
        WHERE p.product_id = :product_id
    ");
    $prodStmt->execute(['product_id' => $productId]);
    $product = $prodStmt->fetch();

    if (!$product) {
        header("Location: index.php");
        exit;
    }

    $varStmt = $db->prepare("SELECT * FROM product_variants WHERE product_id = :product_id ORDER BY price ASC");
    $varStmt->execute(['product_id' => $productId]);
    $variants = $varStmt->fetchAll();

    $imgStmt = $db->prepare("SELECT * FROM product_color_images WHERE product_id = :product_id ORDER BY is_thumbnail DESC, image_id ASC");
    $imgStmt->execute(['product_id' => $productId]);
    $images = $imgStmt->fetchAll();

    $revStmt = $db->prepare("
        SELECT r.*, u.full_name,
               (SELECT COUNT(*) FROM order_items oi 
                INNER JOIN orders o ON oi.order_id = o.order_id 
                INNER JOIN product_variants pv ON oi.variant_id = pv.variant_id 
                WHERE o.user_id = r.user_id AND pv.product_id = r.product_id) > 0 as is_verified
        FROM reviews r
        INNER JOIN users u ON r.user_id = u.id
        WHERE r.product_id = :product_id AND r.status = 'approved'
        ORDER BY r.created_at DESC
    ");
    $revStmt->execute(['product_id' => $productId]);
    $reviews = $revStmt->fetchAll();

    $avgRating = 0;
    $totalReviews = count($reviews);
    if ($totalReviews > 0) {
        $sum = 0;
        foreach ($reviews as $rev) {
            $sum += $rev['rating'];
        }
        $avgRating = round($sum / $totalReviews, 1);
    }

    $isWishlisted = false;
    if (isset($_SESSION['user_id'])) {
        $wishCheck = $db->prepare("SELECT 1 FROM wishlist WHERE user_id = :user_id AND product_id = :product_id");
        $wishCheck->execute([
            'user_id' => $_SESSION['user_id'],
            'product_id' => $productId
        ]);
        $isWishlisted = (bool) $wishCheck->fetchColumn();
    }

} catch (PDOException $e) {
    error_log("Product detail load error: " . $e->getMessage());
    $isWishlisted = false;
    header("Location: index.php");
    exit;
}

$colors = [];
$storages = [];
$rams = [];
foreach ($variants as $v) {
    if ($v['color'] && !in_array($v['color'], $colors))
        $colors[] = $v['color'];
    if ($v['storage_gb'] && !in_array($v['storage_gb'], $storages))
        $storages[] = $v['storage_gb'];
    if ($v['ram_gb'] && !in_array($v['ram_gb'], $rams))
        $rams[] = $v['ram_gb'];
}
sort($storages);
sort($rams);
?>

<main class="detail-container" id="main-content">
    
    <div class="detail-breadcrumb">
        <a href="index.php">Home</a>
        <span class="breadcrumb-separator">/</span>
        <a href="index.php">Catalog</a>
        <span class="breadcrumb-separator">/</span>
        <a
            href="index.php?brand=<?php echo urlencode($product['brand_name']); ?>"><?php echo sanitizeInput($product['brand_name']); ?></a>
        <span class="breadcrumb-separator">/</span>
        <span class="breadcrumb-current"><?php echo sanitizeInput($product['product_name']); ?></span>
    </div>

    <div class="product-detail-layout">
        
        <div class="product-gallery-column">
            <div class="gallery-wrapper">
                <div class="main-preview-container">
                    <img id="main-gallery-preview" src="" alt="Product Preview">
                </div>
                <div class="thumbnails-row" id="gallery-thumbnails">
                    
                </div>
            </div>
        </div>

        <div class="product-info-column">
            <span class="info-brand-label"><?php echo sanitizeInput($product['brand_name']); ?></span>
            <h1 class="info-title"><?php echo sanitizeInput($product['product_name']); ?></h1>

            <div class="info-rating-row">
                <?php if ($totalReviews > 0): ?>
                    <span class="rating-stars-fill">
                        <?php
                        $stars = round($avgRating);
                        for ($i = 1; $i <= 5; $i++) {
                            echo $i <= $stars ? '★' : '☆';
                        }
                        ?>
                    </span>
                    <span class="rating-text"><strong><?php echo $avgRating; ?></strong> (<?php echo $totalReviews; ?>
                        reviews)</span>
                <?php else: ?>
                    <span class="rating-stars-empty">☆☆☆☆☆</span>
                    <span class="rating-text">No reviews yet</span>
                <?php endif; ?>
            </div>

            <div class="info-price-row">
                <span class="price-val" id="display-price">₹0.00</span>
                <span class="price-tax-label">Includes all taxes</span>
            </div>

            <hr class="info-divider">

            <?php
            $specs = [];
            if ($product['specifications']) {
                $specs = json_decode($product['specifications'], true);
            }
            if (!empty($specs)):
                ?>
                <div class="info-specs-summary">
                    <?php foreach (array_slice($specs, 0, 3) as $k => $v): ?>
                        <div class="spec-summary-pill">
                            <strong><?php echo sanitizeInput($k); ?>:</strong> <?php echo sanitizeInput($v); ?>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <form action="<?php echo $relativePrefix; ?>api/cart/index.php" method="POST" id="add-to-cart-form">
                <input type="hidden" name="action" value="add">
                <input type="hidden" name="variant_id" id="selected-variant-id" value="">

                <?php if (!empty($colors)): ?>
                    <div class="selector-group">
                        <label class="selector-label">Select Color</label>
                        <div class="selector-options" id="color-options">
                            <?php foreach ($colors as $index => $color): ?>
                                <button type="button" class="option-pill color-pill <?php echo $index === 0 ? 'active' : ''; ?>"
                                    data-color="<?php echo sanitizeInput($color); ?>">
                                    <?php echo sanitizeInput($color); ?>
                                </button>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <?php if (!empty($storages)): ?>
                    <div class="selector-group">
                        <label class="selector-label">Select Storage</label>
                        <div class="selector-options" id="storage-options">
                            <?php foreach ($storages as $index => $st): ?>
                                <button type="button" class="option-pill <?php echo $index === 0 ? 'active' : ''; ?>"
                                    data-storage="<?php echo $st; ?>">
                                    <?php echo $st; ?> GB
                                </button>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <?php if (!empty($rams)): ?>
                    <div class="selector-group">
                        <label class="selector-label">Select RAM</label>
                        <div class="selector-options" id="ram-options">
                            <?php foreach ($rams as $index => $ram): ?>
                                <button type="button" class="option-pill <?php echo $index === 0 ? 'active' : ''; ?>"
                                    data-ram="<?php echo $ram; ?>">
                                    <?php echo $ram; ?> GB
                                </button>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <div class="stock-status-row" id="stock-status-container">
                    <span class="material-symbols-rounded">check_circle</span>
                    <span id="stock-status-text">In Stock</span>
                </div>

                <div class="purchase-actions-row">
                    <div class="quantity-input-wrapper">
                        <button type="button" class="qty-btn" id="qty-minus">-</button>
                        <input type="number" name="quantity" id="quantity-input" value="1" min="1" readonly>
                        <button type="button" class="qty-btn" id="qty-plus">+</button>
                    </div>
                    <button type="submit" class="btn-purchase btn-purchase-primary" id="add-cart-btn">
                        <span class="material-symbols-rounded">shopping_cart</span> Add to Cart
                    </button>
                    <button type="button" class="btn-wishlist-detail <?php echo $isWishlisted ? 'active' : ''; ?>"
                        data-product-id="<?php echo $product['product_id']; ?>" title="Add to Wishlist">
                        <span class="material-symbols-rounded">favorite</span>
                    </button>
                </div>
            </form>

            <hr class="info-divider">

            <div class="specs-accordion">
                <details open>
                    <summary>Full Product Specifications</summary>
                    <div class="accordion-content">
                        <table class="specs-table">
                            <tbody>
                                <?php if (!empty($specs)): ?>
                                    <?php foreach ($specs as $key => $val): ?>
                                        <tr>
                                            <th><?php echo sanitizeInput($key); ?></th>
                                            <td><?php echo sanitizeInput($val); ?></td>
                                        </tr>
                                    <?php endforeach; ?>
                                <?php else: ?>
                                    <tr>
                                        <td colspan="2">No detailed specifications available.</td>
                                    </tr>
                                <?php endif; ?>
                            </tbody>
                        </table>
                    </div>
                </details>
            </div>

            <div class="description-section">
                <h3>Description</h3>
                <p>
                    <?php echo sanitizeInput($product['description']); ?>
                </p>
            </div>
        </div>
    </div>

    <section class="detail-reviews-section">
        <div class="reviews-section-header">
            <h2>Reviews (<?php echo $totalReviews; ?>)</h2>

            <?php if (isset($_SESSION['user_id'])): ?>
                <button class="btn-write-review" id="btn-show-review-form">Write a Review</button>
            <?php else: ?>
                <a href="<?php echo $relativePrefix; ?>user/login.php" class="btn-write-review" style="text-decoration: none;">Sign in to Review</a>
            <?php endif; ?>
        </div>

        <?php if (isset($_SESSION['user_id'])): ?>
            <div class="write-review-container" id="review-form-container" style="display: none;">
                <form action="<?php echo $relativePrefix; ?>api/reviews/index.php" method="POST" id="submit-review-form">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <input type="hidden" name="product_id" value="<?php echo $productId; ?>">

                    <div class="form-group" style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Rating</label>
                        <div class="rating-input-stars">
                            <span class="star-rating-select" data-rating="1">★</span>
                            <span class="star-rating-select" data-rating="2">★</span>
                            <span class="star-rating-select" data-rating="3">★</span>
                            <span class="star-rating-select" data-rating="4">★</span>
                            <span class="star-rating-select" data-rating="5">★</span>
                            <input type="hidden" name="rating" id="review-rating-val" value="5">
                        </div>
                    </div>

                    <div class="form-group" style="margin-bottom: 1.5rem;">
                        <label for="comment" style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Your
                            Comment</label>
                        <textarea id="comment" name="comment" rows="4"
                            style="width: 100%; border-radius: 8px; border: 1px solid var(--input-border); padding: 0.75rem; font-family: inherit; font-size: 0.95rem; resize: vertical;"
                            required placeholder="Tell us about your experience with this product..."></textarea>
                    </div>

                    <div style="display: flex; gap: 1rem;">
                        <button type="submit" class="btn-submit-review">Submit Review</button>
                        <button type="button" class="btn-cancel-review" id="btn-hide-review-form">Cancel</button>
                    </div>
                </form>
            </div>
        <?php endif; ?>

        <?php if ($totalReviews > 0): ?>
            <div class="reviews-list-grid">
                <?php foreach ($reviews as $rev): ?>
                    <div class="review-item-card">
                        <div class="review-card-header">
                            <div>
                                <span class="review-author"><?php echo sanitizeInput($rev['full_name']); ?></span>
                                <?php if ($rev['is_verified']): ?>
                                    <span class="verified-badge">
                                        <span class="material-symbols-rounded">check_circle</span> Verified Purchase
                                    </span>
                                <?php endif; ?>
                            </div>
                            <span class="review-date"><?php echo date('M d, Y', strtotime($rev['created_at'])); ?></span>
                        </div>
                        <div class="review-rating-stars">
                            <?php for ($i = 1; $i <= 5; $i++): ?>
                                <?php echo $i <= $rev['rating'] ? '★' : '☆'; ?>
                            <?php endfor; ?>
                        </div>
                        <p class="review-comment-text"><?php echo sanitizeInput($rev['comment']); ?></p>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php else: ?>
            <div class="empty-reviews-state">
                <span class="material-symbols-rounded"
                    style="font-size: 3rem; color: var(--text-secondary-color); margin-bottom: 1rem;">chat_bubble_outline</span>
                <p>Be the first to review this product!</p>
            </div>
        <?php endif; ?>
    </section>
</main>

<script>
    
    const productVariants = <?php echo json_encode($variants); ?>;
    const productImages = <?php echo json_encode($images); ?>;
    const relativePrefix = '<?php echo $relativePrefix; ?>';

    let activeColor = '';
    let activeStorage = null;
    let activeRam = null;

    document.addEventListener('DOMContentLoaded', () => {
        
        const firstColorPill = document.querySelector('.color-pill');
        if (firstColorPill) {
            activeColor = firstColorPill.getAttribute('data-color');
        }

        if (productVariants.length > 0) {
            const sortedVars = [...productVariants];
            
            const match = sortedVars.find(v => v.color === activeColor);
            if (match) {
                activeStorage = match.storage_gb;
                activeRam = match.ram_gb;
            } else {
                activeStorage = sortedVars[0].storage_gb;
                activeRam = sortedVars[0].ram_gb;
            }
        }

        updateUI();

        document.querySelectorAll('.color-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                activeColor = btn.getAttribute('data-color');
                document.querySelectorAll('.color-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const validVariants = productVariants.filter(v => v.color === activeColor);
                if (validVariants.length > 0) {
                    
                    const stillValid = validVariants.find(v => v.storage_gb === activeStorage && v.ram_gb === activeRam);
                    if (!stillValid) {
                        activeStorage = validVariants[0].storage_gb;
                        activeRam = validVariants[0].ram_gb;
                    }
                }
                updateUI();
            });
        });

        document.querySelectorAll('[data-storage]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeStorage = parseInt(btn.getAttribute('data-storage'));
                updateUI();
            });
        });

        document.querySelectorAll('[data-ram]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeRam = parseInt(btn.getAttribute('data-ram'));
                updateUI();
            });
        });

        const qtyInput = document.getElementById('quantity-input');
        document.getElementById('qty-plus').addEventListener('click', () => {
            qtyInput.value = parseInt(qtyInput.value) + 1;
        });
        document.getElementById('qty-minus').addEventListener('click', () => {
            const val = parseInt(qtyInput.value);
            if (val > 1) qtyInput.value = val - 1;
        });

        const btnShowReview = document.getElementById('btn-show-review-form');
        const btnHideReview = document.getElementById('btn-hide-review-form');
        const reviewFormContainer = document.getElementById('review-form-container');

        if (btnShowReview && reviewFormContainer) {
            btnShowReview.addEventListener('click', () => {
                reviewFormContainer.style.display = 'block';
                btnShowReview.style.display = 'none';
            });
        }
        if (btnHideReview && reviewFormContainer) {
            btnHideReview.addEventListener('click', () => {
                reviewFormContainer.style.display = 'none';
                if (btnShowReview) btnShowReview.style.display = 'block';
            });
        }

        const starsSelect = document.querySelectorAll('.star-rating-select');
        const ratingInput = document.getElementById('review-rating-val');

        starsSelect.forEach(star => {
            star.addEventListener('click', () => {
                const rating = parseInt(star.getAttribute('data-rating'));
                ratingInput.value = rating;

                starsSelect.forEach(s => {
                    const sRating = parseInt(s.getAttribute('data-rating'));
                    if (sRating <= rating) {
                        s.classList.add('selected');
                    } else {
                        s.classList.remove('selected');
                    }
                });
            });
        });

        starsSelect.forEach(s => s.classList.add('selected'));

        const reviewForm = document.getElementById('submit-review-form');
        if (reviewForm) {
            reviewForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(reviewForm);
                fetch(reviewForm.getAttribute('action'), {
                    method: 'POST',
                    body: formData
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            if (window.showToast) window.showToast(data.message || 'Review submitted successfully!', 'success');
                            else alert(data.message);
                            reviewForm.reset();
                            if (reviewFormContainer) reviewFormContainer.style.display = 'none';
                            if (btnShowReview) btnShowReview.style.display = 'block';
                        } else {
                            if (window.showToast) window.showToast(data.message || 'Failed to submit review.', 'error');
                            else alert(data.message || 'Failed to submit review.');
                        }
                    })
                    .catch(err => {
                        console.error(err);
                        if (window.showToast) window.showToast('An error occurred. Please try again.', 'error');
                        else alert('An error occurred. Please try again.');
                    });
            });
        }

        const cartForm = document.getElementById('add-to-cart-form');
        if (cartForm) {
            cartForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const variantId = document.getElementById('selected-variant-id').value;
                const quantity = document.getElementById('quantity-input').value;

                if (!variantId) {
                    if (window.showToast) window.showToast('Please select a valid product configuration.', 'info');
                    else alert('Please select a valid product configuration.');
                    return;
                }

                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                const siteRoot = document.querySelector('meta[name="site-root"]')?.getAttribute('content') || '/';
                const cartApiPath = siteRoot + 'api/cart/index.php';

                const formData = new FormData();
                formData.append('action', 'add');
                formData.append('variant_id', variantId);
                formData.append('quantity', quantity);
                if (csrfToken) formData.append('csrf_token', csrfToken);

                fetch(cartApiPath, {
                    method: 'POST',
                    body: formData,
                    headers: { 'X-Requested-With': 'XMLHttpRequest' }
                })
                    .then(res => {
                        if (res.status === 401) {
                            window.location.href = siteRoot + 'user/login.php';
                            throw new Error('Login required');
                        }
                        return res.json();
                    })
                    .then(data => {
                        if (data.success) {
                            window.location.href = siteRoot + 'cart/index.php';
                        } else {
                            if (window.showToast) window.showToast(data.message || 'Failed to add item to cart.', 'error');
                            else alert(data.message || 'Failed to add item to cart.');
                        }
                    })
                    .catch(err => {
                        if (err.message !== 'Login required') {
                            console.error(err);
                            if (window.showToast) window.showToast('An error occurred. Please try again.', 'error');
                            else alert('An error occurred. Please try again.');
                        }
                    });
            });
        }
    });
    function updateUI() {
        
        document.querySelectorAll('[data-storage]').forEach(btn => {
            const st = parseInt(btn.getAttribute('data-storage'));
            if (st === activeStorage) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }

            const match = productVariants.find(v => v.color === activeColor && v.storage_gb === st);
            btn.disabled = !match;
        });

        document.querySelectorAll('[data-ram]').forEach(btn => {
            const ram = parseInt(btn.getAttribute('data-ram'));
            if (ram === activeRam) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }

            const match = productVariants.find(v => v.color === activeColor && v.storage_gb === activeStorage && v.ram_gb === ram);
            btn.disabled = !match;
        });

        const matchingVariant = productVariants.find(v =>
            v.color === activeColor &&
            v.storage_gb === activeStorage &&
            v.ram_gb === activeRam
        );

        const priceText = document.getElementById('display-price');
        const stockContainer = document.getElementById('stock-status-container');
        const stockText = document.getElementById('stock-status-text');
        const varInput = document.getElementById('selected-variant-id');
        const addBtn = document.getElementById('add-cart-btn');

        if (matchingVariant) {
            priceText.textContent = '₹' + parseFloat(matchingVariant.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            varInput.value = matchingVariant.variant_id;

            if (parseInt(matchingVariant.stock_quantity) > 0) {
                stockText.textContent = `In Stock (${matchingVariant.stock_quantity} available)`;
                stockContainer.className = 'stock-status-row stock-in-stock';
                stockContainer.querySelector('span').textContent = 'check_circle';
                addBtn.disabled = false;
            } else {
                stockText.textContent = 'Out of Stock';
                stockContainer.className = 'stock-status-row stock-out-of-stock';
                stockContainer.querySelector('span').textContent = 'error';
                addBtn.disabled = true;
            }
        } else {
            priceText.textContent = 'Unavailable';
            varInput.value = '';
            stockText.textContent = 'Configuration Unavailable';
            stockContainer.className = 'stock-status-row stock-out-of-stock';
            stockContainer.querySelector('span').textContent = 'error';
            addBtn.disabled = true;
        }

        const colorImages = productImages.filter(img => img.color === activeColor);
        const mainPreview = document.getElementById('main-gallery-preview');
        const thumbsRow = document.getElementById('gallery-thumbnails');

        thumbsRow.innerHTML = ''; 

        if (colorImages.length > 0) {
            
            const primary = colorImages.find(img => img.is_thumbnail == 1) || colorImages[0];
            mainPreview.src = relativePrefix + 'assets/media/products/' + primary.image_url;

            colorImages.forEach((img, idx) => {
                const thumbDiv = document.createElement('div');
                thumbDiv.className = 'thumb-item' + (img.image_url === primary.image_url ? ' active' : '');

                const thumbImg = document.createElement('img');
                thumbImg.src = relativePrefix + 'assets/media/products/' + img.image_url;
                thumbImg.alt = 'Thumbnail ' + (idx + 1);

                thumbDiv.appendChild(thumbImg);

                thumbDiv.addEventListener('click', () => {
                    mainPreview.src = relativePrefix + 'assets/media/products/' + img.image_url;
                    document.querySelectorAll('.thumb-item').forEach(d => d.classList.remove('active'));
                    thumbDiv.classList.add('active');
                });

                thumbsRow.appendChild(thumbDiv);
            });
        } else {
            
            mainPreview.src = '';
        }
    }
</script>

<?php include dirname(__DIR__) . '/includes/footer.php'; ?>