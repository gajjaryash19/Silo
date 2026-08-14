<?php
// Shared Product Card Component
// Expects: $prod (array), $wishlistIds (array), $relativePrefix (string)
$isWishlisted = in_array($prod['product_id'], $wishlistIds ?? []);
$relativePrefix = $relativePrefix ?? '';
$detailUrl = str_contains($_SERVER['PHP_SELF'], '/views/') 
    ? 'detail.php?id=' . $prod['product_id'] 
    : $relativePrefix . 'views/products/detail.php?id=' . $prod['product_id'];
$imgSrc = !empty($prod['image_url']) 
    ? $relativePrefix . 'assets/media/products/' . sanitizeInput($prod['image_url']) 
    : null;
?>
<div class="product-item-card">
    <button type="button" class="wishlist-card-btn <?php echo $isWishlisted ? 'active' : ''; ?>" data-product-id="<?php echo $prod['product_id']; ?>" title="Add to Wishlist" aria-label="Add to Wishlist">
        <span class="material-symbols-rounded">favorite</span>
    </button>
    <a href="<?php echo $detailUrl; ?>" class="product-link">
        <div class="product-image-container">
            <?php if ($imgSrc): ?>
                <img src="<?php echo $imgSrc; ?>" alt="<?php echo sanitizeInput($prod['product_name']); ?>" class="product-card-img" loading="lazy">
            <?php else: ?>
                <div class="product-card-img-placeholder">
                    <span class="material-symbols-rounded">smartphone</span>
                </div>
            <?php endif; ?>
        </div>
        <div class="product-info">
            <span class="product-brand-tag"><?php echo sanitizeInput($prod['brand_name'] ?? ''); ?></span>
            <h3 class="product-title"><?php echo sanitizeInput($prod['product_name']); ?></h3>
            <div class="product-rating-row">
                <?php if (!empty($prod['review_count']) && $prod['review_count'] > 0): ?>
                    <span class="rating-stars">
                        <?php
                        $stars = (int)round($prod['avg_rating']);
                        for ($i = 1; $i <= 5; $i++) {
                            echo $i <= $stars ? '★' : '☆';
                        }
                        ?>
                    </span>
                    <span class="rating-value"><?php echo number_format($prod['avg_rating'], 1); ?> (<?php echo $prod['review_count']; ?>)</span>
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
