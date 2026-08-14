<?php if (!isset($hideFooter) || !$hideFooter): ?>
    <footer class="main-footer">
        <div class="footer-grid">
            <div class="footer-column brand-col">
                <div class="footer-brand">
                    <img src="<?php echo $relativePrefix; ?>assets/media/logo/logo.png" alt="The Mobile Store Logo" class="footer-logo">
                    <span class="footer-brand-name">The Mobile Store</span>
                </div>
                <p class="footer-description">
                    Your premier destination for the latest premium smartphones, smartwatches, and mobile accessories. Discover cutting-edge technology with seamless design.
                </p>
                <div class="footer-socials">
                    <a href="#" class="social-btn" title="Facebook">
                        <span class="material-symbols-rounded">public</span>
                    </a>
                    <a href="#" class="social-btn" title="Twitter/X">
                        <span class="material-symbols-rounded">share</span>
                    </a>
                    <a href="#" class="social-btn" title="Instagram">
                        <span class="material-symbols-rounded">photo_camera</span>
                    </a>
                </div>
            </div>
            <div class="footer-column">
                <h4 class="footer-heading">Shop</h4>
                <ul class="footer-links-list">
                    <li><a href="<?php echo $relativePrefix; ?>views/products/index.php">All Products</a></li>
                    <li><a href="<?php echo $relativePrefix; ?>views/products/index.php?category=phones">Smartphones</a></li>
                    <li><a href="<?php echo $relativePrefix; ?>views/products/index.php?category=watches">Watches & Accessories</a></li>
                </ul>
            </div>
            <div class="footer-column">
                <h4 class="footer-heading">Services</h4>
                <ul class="footer-links-list">
                    <li><a href="<?php echo $relativePrefix; ?>views/cart/index.php">Shopping Cart</a></li>
                    <li><a href="<?php echo $relativePrefix; ?>views/checkout/index.php">Checkout</a></li>
                </ul>
            </div>
            <div class="footer-column">
                <h4 class="footer-heading">Account</h4>
                <ul class="footer-links-list">
                    <?php if (isset($_SESSION['user_id'])): ?>
                        <li><a href="<?php echo $relativePrefix; ?>views/user/profile.php">My Profile</a></li>
                        <li><a href="<?php echo $relativePrefix; ?>views/user/profile.php?tab=order-history">My Orders</a></li>
                        <li><a href="<?php echo $serverApiRoot; ?>auth/logout.php" class="logout-link">Sign Out</a></li>
                    <?php else: ?>
                        <li><a href="<?php echo $relativePrefix; ?>views/user/login.php">Sign In</a></li>
                        <li><a href="<?php echo $relativePrefix; ?>views/user/register.php">Register</a></li>
                    <?php endif; ?>
                </ul>
            </div>
        </div>
        <hr class="footer-divider">
        <div class="footer-bottom">
            <p class="footer-copyright">&copy; <?php echo date("Y"); ?> The Mobile Store. All rights reserved.</p>
            <div class="footer-bottom-links">
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Service</a>
            </div>
        </div>
    </footer>
<?php endif; ?>
<button class="back-to-top-btn" id="backToTopBtn" aria-label="Back to top">
    <span class="material-symbols-rounded">arrow_upward</span>
</button>
<div class="toast-container" id="toast-container" aria-live="polite"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" defer></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js" defer></script>
<script src="<?php echo isset($relativePrefix) ? $relativePrefix : ''; ?>assets/js/pages/script.js" defer></script>
<script src="<?php echo isset($relativePrefix) ? $relativePrefix : ''; ?>assets/js/utils/animations.js" defer></script>
</body>
</html>
