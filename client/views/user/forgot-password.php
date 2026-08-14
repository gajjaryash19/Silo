<?php
require_once __DIR__ . '/../../../server/middleware/AuthMiddleware.php';
AuthMiddleware::requireGuest(false);
$hideNavbar = true;
$hideFooter = true;
$pageTitle = "Forgot Password - The Mobile Store";
include __DIR__ . '/../../includes/header.php';
?>
<div class="form-page">
    <div class="form-container">
        <div class="form-left">
            <img src="../../assets/media/svg/forms/login.svg" alt="Forgot password form svg">
        </div>
        <div class="form-right">
            <div class="form-card">
                <div class="logo-container">
                    <img src="../../assets/media/logo/logo.png" alt="The Mobile Store Logo">
                    <h4>
                        The Mobile Store
                    </h4>
                </div>
                <div class="form-header">
                    <h2>Forgot Password?</h2>
                    <p>Enter your registered email address to receive a password reset link.</p>
                </div>
                <div id="alert-container"></div>
                <form action="../../../server/api/auth/forgot-password.php" method="POST" class="auth-form" id="forgot-password-form">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">mail</span>
                            <input type="email" id="email" name="email" placeholder="john@example.com" required>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">Send Reset Link</button>
                    <p class="auth-footer">
                        Remember your password? <a href="login.php">Login here</a>
                    </p>
                </form>
            </div>
        </div>
    </div>
</div>
<script src="../../assets/js/utils/auth.js"></script>
<?php include __DIR__ . '/../../includes/footer.php'; ?>
