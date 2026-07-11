<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../server/config/database.php';

// Force authentication
AuthMiddleware::requireAuth(false);

$pageTitle = "Checkout - The Mobile Store";
include __DIR__ . '/../includes/header.php';

$userId = $_SESSION['user_id'];
$db = getDatabaseConnection();

try {
    // 1. Fetch user information
    $userStmt = $db->prepare("SELECT full_name, email, phone_number, address FROM users WHERE id = :id");
    $userStmt->execute(['id' => $userId]);
    $userData = $userStmt->fetch();

    if (!$userData) {
        // Fallback
        $userData = ['full_name' => '', 'email' => '', 'phone_number' => '', 'address' => ''];
    }

    // 2. Fetch cart items
    $cartStmt = $db->prepare("
        SELECT c.cart_item_id, c.quantity, pv.variant_id, pv.color, pv.storage_gb, pv.ram_gb, pv.price, p.product_name, p.product_id
        FROM cart c
        INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
        INNER JOIN products p ON pv.product_id = p.product_id
        WHERE c.user_id = :user_id
    ");
    $cartStmt->execute(['user_id' => $userId]);
    $cartItems = $cartStmt->fetchAll();

    if (count($cartItems) === 0) {
        // Redirect to cart if empty
        header("Location: ../cart/index.php");
        exit;
    }

} catch (PDOException $e) {
    error_log("Checkout load DB error: " . $e->getMessage());
    header("Location: ../cart/index.php");
    exit;
}

// Calculate summary numbers
$subtotal = 0;
foreach ($cartItems as $item) {
    $subtotal += $item['price'] * $item['quantity'];
}

$shippingThreshold = 1999;
$shippingCost = ($subtotal >= $shippingThreshold) ? 0 : 150;
$grandTotal = $subtotal + $shippingCost;
?>

<link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/pages/checkout.css">

<main class="checkout-page-container">
    <h1 class="checkout-page-title">Checkout</h1>

    <form id="checkout-submission-form" action="api/checkout/index.php" method="POST">
        <div class="checkout-layout">
            <!-- Left: Checkout Information Fields -->
            <section class="checkout-forms-column">
                <!-- Shipping Section -->
                <div class="checkout-section-card">
                    <h2><span class="material-symbols-rounded">local_shipping</span> Shipping Information</h2>
                    
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="full_name">Full Name</label>
                            <input type="text" id="full_name" name="full_name" value="<?php echo sanitizeInput($userData['full_name']); ?>" required placeholder="Enter your full name">
                        </div>

                        <div class="form-group">
                            <label for="phone_number">Phone Number</label>
                            <input type="tel" id="phone_number" name="phone_number" value="<?php echo sanitizeInput($userData['phone_number']); ?>" required placeholder="e.g. 9876543210">
                        </div>

                        <div class="form-group full-width">
                            <label for="shipping_address">Delivery Address</label>
                            <textarea id="shipping_address" name="shipping_address" rows="4" required placeholder="Street address, City, State, ZIP code"><?php echo sanitizeInput($userData['address']); ?></textarea>
                        </div>
                    </div>
                </div>

                <!-- Payment Section -->
                <div class="checkout-section-card">
                    <h2><span class="material-symbols-rounded">payments</span> Payment Method</h2>
                    
                    <div class="payment-methods-grid">
                        <!-- COD Option -->
                        <label class="payment-method-option active">
                            <input type="radio" name="payment_method" value="cod" checked>
                            <span class="option-content">
                                <span class="material-symbols-rounded method-icon">home</span>
                                <strong class="method-title">Cash on Delivery (COD)</strong>
                                <span class="method-desc">Pay cash when device is delivered.</span>
                            </span>
                        </label>

                        <!-- Card Option -->
                        <label class="payment-method-option">
                            <input type="radio" name="payment_method" value="card">
                            <span class="option-content">
                                <span class="material-symbols-rounded method-icon">credit_card</span>
                                <strong class="method-title">Credit/Debit Card</strong>
                                <span class="method-desc">Pay instantly using visa or mastercard.</span>
                            </span>
                        </label>

                        <!-- UPI Option -->
                        <label class="payment-method-option">
                            <input type="radio" name="payment_method" value="upi">
                            <span class="option-content">
                                <span class="material-symbols-rounded method-icon">qr_code</span>
                                <strong class="method-title">UPI / Instant Pay</strong>
                                <span class="method-desc">Pay using Google Pay, PhonePe, UPI apps.</span>
                            </span>
                        </label>
                    </div>

                    <!-- Card Detail Inputs (hidden by default) -->
                    <div class="payment-subform" id="card-subform" style="display: none;">
                        <div class="credit-card-layout-preview">
                            <div class="card-chip"></div>
                            <div class="card-preview-number" id="preview-card-num">•••• •••• •••• ••••</div>
                            <div class="card-preview-details">
                                <div class="card-preview-name" id="preview-card-name">CARDHOLDER NAME</div>
                                <div class="card-preview-expiry" id="preview-card-exp">MM/YY</div>
                            </div>
                        </div>

                        <div class="form-grid" style="margin-top: 1.5rem;">
                            <div class="form-group full-width">
                                <label for="card_number">Card Number</label>
                                <input type="text" id="card_number" name="card_number" placeholder="4111 2222 3333 4444" maxlength="19">
                            </div>
                            <div class="form-group">
                                <label for="card_expiry">Expiry Date</label>
                                <input type="text" id="card_expiry" name="card_expiry" placeholder="MM/YY" maxlength="5">
                            </div>
                            <div class="form-group">
                                <label for="card_cvv">CVV</label>
                                <input type="password" id="card_cvv" name="card_cvv" placeholder="•••" maxlength="4">
                            </div>
                        </div>
                    </div>

                    <!-- UPI Detail Inputs (hidden by default) -->
                    <div class="payment-subform" id="upi-subform" style="display: none;">
                        <div class="form-group full-width">
                            <label for="upi_id">UPI ID</label>
                            <input type="text" id="upi_id" name="upi_id" placeholder="e.g. yash@okhdfcbank">
                            <p class="upi-hint-text">A payment notification request will be sent to your UPI app.</p>
                        </div>
                    </div>

                    <!-- COD Disclaimer -->
                    <div class="payment-subform" id="cod-subform">
                        <p class="cod-disclaimer-text">🎉 No advance payment is needed! Place your order now, and pay when the delivery driver hands you the package.</p>
                    </div>
                </div>
            </section>

            <!-- Right: Order Summary Review -->
            <aside class="checkout-review-column">
                <div class="review-card">
                    <h3>Review Items</h3>
                    
                    <div class="review-items-list">
                        <?php foreach ($cartItems as $item): ?>
                            <div class="review-item-row">
                                <div class="review-item-info">
                                    <span class="review-item-name"><?php echo sanitizeInput($item['product_name']); ?></span>
                                    <span class="review-item-specs"><?php echo sanitizeInput($item['color']); ?>, <?php echo $item['storage_gb']; ?>GB</span>
                                    <span class="review-item-qty">Qty: <?php echo $item['quantity']; ?></span>
                                </div>
                                <span class="review-item-price">₹<?php echo number_format($item['price'] * $item['quantity'], 2); ?></span>
                            </div>
                        <?php endforeach; ?>
                    </div>

                    <hr class="summary-divider">

                    <div class="summary-row">
                        <span>Subtotal</span>
                        <span>₹<?php echo number_format($subtotal, 2); ?></span>
                    </div>
                    
                    <div class="summary-row">
                        <span>Shipping</span>
                        <span><?php echo $shippingCost > 0 ? '₹' . number_format($shippingCost, 2) : 'Free'; ?></span>
                    </div>

                    <hr class="summary-divider">

                    <div class="summary-row total-row">
                        <span>Total to Pay</span>
                        <span>₹<?php echo number_format($grandTotal, 2); ?></span>
                    </div>

                    <button type="submit" class="btn-place-order" id="btn-submit-checkout">
                        Place Order <span class="material-symbols-rounded">shopping_bag</span>
                    </button>
                    
                    <div class="security-seal">
                        <span class="material-symbols-rounded">lock</span>
                        <span>End-to-End Secure Processing</span>
                    </div>
                </div>
            </aside>
        </div>
    </form>
</main>

<script>
document.addEventListener('DOMContentLoaded', () => {
    const checkoutForm = document.getElementById('checkout-submission-form');
    const paymentOptions = document.querySelectorAll('input[name="payment_method"]');
    const subforms = {
        cod: document.getElementById('cod-subform'),
        card: document.getElementById('card-subform'),
        upi: document.getElementById('upi-subform')
    };

    // 1. Payment subform toggles
    paymentOptions.forEach(opt => {
        opt.addEventListener('change', () => {
            // Remove active style from all labels
            document.querySelectorAll('.payment-method-option').forEach(lbl => lbl.classList.remove('active'));
            
            // Add active style to matching parent
            opt.closest('.payment-method-option').classList.add('active');

            // Toggle subforms
            const selectedMethod = opt.value;
            Object.keys(subforms).forEach(method => {
                if (method === selectedMethod) {
                    subforms[method].style.display = 'block';
                } else {
                    subforms[method].style.display = 'none';
                }
            });

            // Make inputs required/not-required depending on choice
            toggleRequiredFields(selectedMethod);
        });
    });

    function toggleRequiredFields(method) {
        const cardNum = document.getElementById('card_number');
        const cardExp = document.getElementById('card_expiry');
        const cardCvv = document.getElementById('card_cvv');
        const upiId = document.getElementById('upi_id');

        if (method === 'card') {
            cardNum.required = true;
            cardExp.required = true;
            cardCvv.required = true;
            upiId.required = false;
        } else if (method === 'upi') {
            cardNum.required = false;
            cardExp.required = false;
            cardCvv.required = false;
            upiId.required = true;
        } else {
            cardNum.required = false;
            cardExp.required = false;
            cardCvv.required = false;
            upiId.required = false;
        }
    }

    // 2. Interactive Card Input Previews
    const cardNumInput = document.getElementById('card_number');
    const cardExpiryInput = document.getElementById('card_expiry');
    const cardNameInput = document.getElementById('full_name');

    const previewNum = document.getElementById('preview-card-num');
    const previewName = document.getElementById('preview-card-name');
    const previewExp = document.getElementById('preview-card-exp');

    // Auto format Card Number (spaces every 4 digits)
    cardNumInput.addEventListener('input', (e) => {
        let val = cardNumInput.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        let formatted = '';
        for (let i = 0; i < val.length; i++) {
            if (i > 0 && i % 4 === 0) formatted += ' ';
            formatted += val[i];
        }
        cardNumInput.value = formatted;
        previewNum.textContent = formatted || '•••• •••• •••• ••••';
    });

    // Auto format Expiry Date (slash after 2 digits)
    cardExpiryInput.addEventListener('input', () => {
        let val = cardExpiryInput.value.replace(/[^0-9]/g, '');
        if (val.length >= 2) {
            cardExpiryInput.value = val.substring(0, 2) + '/' + val.substring(2, 4);
        } else {
            cardExpiryInput.value = val;
        }
        previewExp.textContent = cardExpiryInput.value || 'MM/YY';
    });

    cardNameInput.addEventListener('input', () => {
        previewName.textContent = cardNameInput.value.toUpperCase() || 'CARDHOLDER NAME';
    });

    // Initialize Card Name Preview with default input val
    previewName.textContent = cardNameInput.value.toUpperCase() || 'CARDHOLDER NAME';

    // 3. AJAX Submission
    checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const btn = document.getElementById('btn-submit-checkout');
        btn.disabled = true;
        btn.textContent = 'Processing Order...';

        const formData = new FormData(checkoutForm);
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        if (csrfToken) formData.append('csrf_token', csrfToken);

        const actionUrl = checkoutForm.getAttribute('action');
        const siteRoot = document.querySelector('meta[name="site-root"]')?.getAttribute('content') || '/';

        fetch(siteRoot + actionUrl, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                // Redirect to Order Success receipt page
                window.location.href = siteRoot + "checkout/success.php?id=" + data.order_id;
            } else {
                alert(data.message || 'Checkout failed. Please try again.');
                btn.disabled = false;
                btn.innerHTML = 'Place Order <span class="material-symbols-rounded">shopping_bag</span>';
            }
        })
        .catch(err => {
            console.error(err);
            alert('An error occurred during payment processing. Please try again.');
            btn.disabled = false;
            btn.innerHTML = 'Place Order <span class="material-symbols-rounded">shopping_bag</span>';
        });
    });
});
</script>

<?php include __DIR__ . '/../includes/footer.php'; ?>
