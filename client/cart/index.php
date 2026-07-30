<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

AuthMiddleware::requireAuth(false);

$pageTitle = "Shopping Cart - The Mobile Store";
include __DIR__ . '/../includes/header.php';

$userId = $_SESSION['user_id'];
$db = getDatabaseConnection();

try {
    
    $stmt = $db->prepare("
        SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.color, pv.storage_gb, pv.ram_gb, pv.price, pv.stock_quantity, p.product_name, p.product_id,
               (SELECT image_url FROM product_color_images pci 
                WHERE pci.product_id = p.product_id AND pci.color = pv.color 
                ORDER BY pci.is_thumbnail DESC, pci.image_id ASC LIMIT 1) as image_url
        FROM cart c
        INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE c.user_id = :user_id
        ORDER BY c.added_at DESC
    ");
    $stmt->execute(['user_id' => $userId]);
    $cartItems = $stmt->fetchAll();

} catch (PDOException $e) {
    error_log("Cart load DB error: " . $e->getMessage());
    $cartItems = [];
}

$subtotal = 0;
foreach ($cartItems as $item) {
    $subtotal += $item['price'] * $item['quantity'];
}

$shippingThreshold = 1999;
$shippingCost = ($subtotal >= $shippingThreshold || $subtotal == 0) ? 0 : 150;
$grandTotal = $subtotal + $shippingCost;
?>

<main class="cart-page-container" id="main-content">
    <h1 class="cart-page-title">Shopping Cart</h1>

    <?php if (count($cartItems) > 0): ?>
        <div class="cart-layout">
            
            <section class="cart-items-column">
                <div class="cart-items-list" id="cart-list-container">
                    <?php foreach ($cartItems as $item): ?>
                        <?php 
                        $itemSubtotal = $item['price'] * $item['quantity'];
                        ?>
                        <div class="cart-item-card" data-cart-item-id="<?php echo $item['cart_item_id']; ?>" data-price="<?php echo $item['price']; ?>" data-stock="<?php echo $item['stock_quantity']; ?>">
                            
                            <div class="item-thumbnail-wrapper">
                                <?php if ($item['image_url']): ?>
                                    <img src="<?php echo $relativePrefix; ?>assets/media/products/<?php echo sanitizeInput($item['image_url']); ?>" alt="<?php echo sanitizeInput($item['product_name']); ?>">
                                <?php else: ?>
                                    <div class="item-thumbnail-placeholder">
                                        <span class="material-symbols-rounded">smartphone</span>
                                    </div>
                                <?php endif; ?>
                            </div>

                            <div class="item-details">
                                <a href="../products/detail.php?id=<?php echo $item['product_id']; ?>" class="item-title">
                                    <?php echo sanitizeInput($item['product_name']); ?>
                                </a>
                                <p class="item-specs">
                                    Color: <?php echo sanitizeInput($item['color']); ?> | 
                                    Storage: <?php echo $item['storage_gb']; ?>GB | 
                                    RAM: <?php echo $item['ram_gb']; ?>GB
                                </p>
                                <span class="item-unit-price">₹<?php echo number_format($item['price'], 2); ?> each</span>
                            </div>

                            <div class="item-quantity-row">
                                <div class="quantity-input-wrapper">
                                    <button type="button" class="qty-btn cart-qty-minus">-</button>
                                    <input type="number" class="qty-input-field" value="<?php echo $item['quantity']; ?>" readonly>
                                    <button type="button" class="qty-btn cart-qty-plus">+</button>
                                </div>
                            </div>

                            <div class="item-actions-column">
                                <span class="item-subtotal-price">₹<?php echo number_format($itemSubtotal, 2); ?></span>
                                <button type="button" class="item-remove-btn" title="Remove item">
                                    <span class="material-symbols-rounded">delete</span> Remove
                                </button>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </section>

            <aside class="cart-summary-column">
                <div class="summary-card">
                    <h3>Order Summary</h3>
                    
                    <div class="summary-row">
                        <span>Subtotal</span>
                        <span id="summary-subtotal">₹<?php echo number_format($subtotal, 2); ?></span>
                    </div>
                    
                    <div class="summary-row">
                        <span>Shipping</span>
                        <span id="summary-shipping"><?php echo $shippingCost > 0 ? '₹' . number_format($shippingCost, 2) : 'Free'; ?></span>
                    </div>
                    
                    <div class="summary-row tax-row">
                        <span>GST (18% included)</span>
                        <span id="summary-tax">₹<?php echo number_format($subtotal - ($subtotal / 1.18), 2); ?></span>
                    </div>

                    <hr class="summary-divider">

                    <div class="summary-row total-row">
                        <span>Total</span>
                        <span id="summary-total">₹<?php echo number_format($grandTotal, 2); ?></span>
                    </div>

                    <a href="../checkout/index.php" class="btn-checkout">
                        Proceed to Checkout <span class="material-symbols-rounded">arrow_forward</span>
                    </a>
                    
                    <div class="free-shipping-progress" id="shipping-progress-box">
                        <?php if ($shippingCost > 0): ?>
                            <?php $needed = $shippingThreshold - $subtotal; ?>
                            <p>Add <strong>₹<?php echo number_format($needed, 2); ?></strong> more for FREE shipping!</p>
                        <?php else: ?>
                            <p class="free-shipping-eligible">🎉 Your order qualifies for Free Shipping!</p>
                        <?php endif; ?>
                    </div>
                </div>
            </aside>
        </div>
    <?php else: ?>
        
        <div class="empty-cart-state">
            <span class="material-symbols-rounded">shopping_cart</span>
            <h2>Your cart is empty</h2>
            <p>Looks like you haven't added any products to your cart yet.</p>
            <a href="../products/index.php" class="hero-btn hero-btn-primary" style="margin-top: 1.5rem; text-decoration: none;">Continue Shopping</a>
        </div>
    <?php endif; ?>
</main>

<script>
document.addEventListener('DOMContentLoaded', () => {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const siteRoot = document.querySelector('meta[name="site-root"]')?.getAttribute('content') || '/';
    const apiPath = siteRoot + "api/cart/index.php";

    document.querySelectorAll('.cart-qty-plus').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.cart-item-card');
            if (card.dataset.updating === 'true') return;

            const cartItemId = card.getAttribute('data-cart-item-id');
            const qtyInput = card.querySelector('.qty-input-field');
            const currentQty = parseInt(qtyInput.value);
            const maxStock = parseInt(card.getAttribute('data-stock'));

            if (currentQty >= maxStock) {
                if (window.showToast) window.showToast(`Cannot add more. Only ${maxStock} items available in stock.`, 'info');
                else alert(`Cannot add more. Only ${maxStock} items available in stock.`);
                return;
            }

            updateQuantity(cartItemId, currentQty + 1, qtyInput, card);
        });
    });

    document.querySelectorAll('.cart-qty-minus').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.cart-item-card');
            if (card.dataset.updating === 'true') return;

            const cartItemId = card.getAttribute('data-cart-item-id');
            const qtyInput = card.querySelector('.qty-input-field');
            const currentQty = parseInt(qtyInput.value);

            if (currentQty <= 1) {
                
                removeItem(cartItemId, card);
                return;
            }

            updateQuantity(cartItemId, currentQty - 1, qtyInput, card);
        });
    });

    document.querySelectorAll('.item-remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.cart-item-card');
            if (card.dataset.updating === 'true') return;
            const cartItemId = card.getAttribute('data-cart-item-id');
            removeItem(cartItemId, card);
        });
    });

    function updateQuantity(cartItemId, qty, inputElement, cardElement) {
        const previousQty = parseInt(inputElement.value);

        cardElement.dataset.updating = 'true';
        cardElement.classList.add('is-loading');
        const plusBtn = cardElement.querySelector('.cart-qty-plus');
        const minusBtn = cardElement.querySelector('.cart-qty-minus');
        if (plusBtn) plusBtn.disabled = true;
        if (minusBtn) minusBtn.disabled = true;

        inputElement.value = qty;

        const formData = new FormData();
        formData.append('action', 'update');
        formData.append('cart_item_id', cartItemId);
        formData.append('quantity', qty);
        if (csrfToken) formData.append('csrf_token', csrfToken);

        fetch(apiPath, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                
                const price = parseFloat(cardElement.getAttribute('data-price'));
                const lineTotal = price * qty;
                cardElement.querySelector('.item-subtotal-price').textContent = '₹' + lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

                recalculateTotals();
            } else {
                inputElement.value = previousQty;
                if (window.showToast) window.showToast(data.message || 'Failed to update quantity.', 'error');
                else alert(data.message || 'Failed to update quantity.');
            }
        })
        .catch(err => {
            console.error(err);
            inputElement.value = previousQty;
            if (window.showToast) window.showToast('An error occurred. Please try again.', 'error');
            else alert('An error occurred. Please try again.');
        })
        .finally(() => {
            
            delete cardElement.dataset.updating;
            cardElement.classList.remove('is-loading');
            if (plusBtn) plusBtn.disabled = false;
            if (minusBtn) minusBtn.disabled = false;
        });
    }

    function removeItem(cartItemId, cardElement) {
        if (!confirm('Are you sure you want to remove this item from your cart?')) return;

        const formData = new FormData();
        formData.append('action', 'remove');
        formData.append('cart_item_id', cartItemId);
        if (csrfToken) formData.append('csrf_token', csrfToken);

        fetch(apiPath, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                cardElement.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => {
                    cardElement.remove();

                    const cartList = document.getElementById('cart-list-container');
                    if (cartList && cartList.children.length === 0) {
                        window.location.reload();
                    } else {
                        recalculateTotals();
                    }
                    if (window.showToast) window.showToast('Item removed from cart', 'success');
                }, 300);
            } else {
                if (window.showToast) window.showToast(data.message || 'Failed to remove item.', 'error');
                else alert(data.message || 'Failed to remove item.');
            }
        })
        .catch(err => {
            console.error(err);
            if (window.showToast) window.showToast('An error occurred. Please try again.', 'error');
            else alert('An error occurred. Please try again.');
        });
    }

    function recalculateTotals() {
        let subtotal = 0;
        document.querySelectorAll('.cart-item-card').forEach(card => {
            const price = parseFloat(card.getAttribute('data-price'));
            const qty = parseInt(card.querySelector('.qty-input-field').value);
            subtotal += price * qty;
        });

        const threshold = 1999;
        const shipping = (subtotal >= threshold || subtotal === 0) ? 0 : 150;
        const grandTotal = subtotal + shipping;
        const tax = subtotal - (subtotal / 1.18);

        document.getElementById('summary-subtotal').textContent = '₹' + subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        document.getElementById('summary-shipping').textContent = shipping > 0 ? '₹' + shipping.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'Free';
        document.getElementById('summary-tax').textContent = '₹' + tax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        document.getElementById('summary-total').textContent = '₹' + grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        const progressBox = document.getElementById('shipping-progress-box');
        if (progressBox) {
            if (shipping > 0) {
                const needed = threshold - subtotal;
                progressBox.innerHTML = `<p>Add <strong>₹${needed.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> more for FREE shipping!</p>`;
            } else {
                progressBox.innerHTML = `<p class="free-shipping-eligible">🎉 Your order qualifies for Free Shipping!</p>`;
            }
        }
    }
});
</script>

<?php include __DIR__ . '/../includes/footer.php'; ?>