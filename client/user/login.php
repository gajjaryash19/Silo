<?php
require_once __DIR__ . '/../../server/middleware/AuthMiddleware.php';
AuthMiddleware::requireGuest(false);

$hideNavbar = true;
$hideFooter = true;

$pageTitle = "Login - The Mobile Store";
include __DIR__ . '/../includes/header.php';
?>

<div class="form-page">
    <div class="form-container">
        <div class="form-left">
            <img src="../assets/media/svg/forms/login.svg" alt="Login form svg">
        </div>

        <div class="form-right">
            <div class="form-card">
                <div class="logo-container">
                    <img src="../assets/media/logo/logo(2).png" alt="The Mobile Store Logo">
                    <h4>
                        The Mobile Store
                    </h4>
                </div>

                <div class="form-header">
                    <h2>Welcome Back</h2>
                    <p>Login to access your account and search our products!</p>
                </div>

                <div id="alert-container"></div>

                <form action="" method="POST" class="auth-form" id="login-form">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">mail</span>
                            <input type="email" id="email" name="email" placeholder="john@example.com" required>
                        </div>
                    </div>

                    <div class="form-group">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <label for="password" style="margin: 0 0.5vw;">Password</label>
                            <a href="forgot-password.php"
                                style="font-size: 0.8rem; text-decoration: none; color: var(--primary-color); font-weight: 600; margin-right: 0.5vw;">Forgot?</a>
                        </div>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">lock</span>
                            <input type="password" id="password" name="password" placeholder="••••••••" required>
                        </div>
                    </div>

                    <div class="form-group"
                        style="flex-direction: row; align-items: center; gap: 0.5rem; margin: 0.2rem 0.5vw;">
                        <input type="checkbox" id="remember_me" name="remember_me"
                            style="width: auto; height: auto; cursor: pointer; padding: 0;">
                        <label for="remember_me"
                            style="text-transform: none; cursor: pointer; font-size: 0.85rem; margin: 0; color: var(--text-secondary-color);">Remember
                            me</label>
                    </div>

                    <button type="submit" class="btn btn-primary">Sign In</button>

                    <p class="auth-footer">
                        Don't have an account? <a href="register.php">Register here</a>
                    </p>
                </form>
            </div>
        </div>
    </div>
</div>

<script src="../assets/js/auth.js"></script>
<?php include __DIR__ . '/../includes/footer.php'; ?>