<?php
require_once __DIR__ . '/../../../server/middleware/AuthMiddleware.php';
AuthMiddleware::requireGuest(false);
$hideNavbar = true;
$hideFooter = true;
$pageTitle = "Register - The Mobile Store";
include __DIR__ . '/../../includes/header.php';
?>
<div class="form-page">
    <div class="form-container">
        <div class="form-left">
            <img src="../../assets/media/svg/forms/register.svg" alt="Register form svg">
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
                    <h2>Create Account</h2>
                    <p>Join us to get the best deals on mobile phones!</p>
                </div>
                <div id="alert-container"></div>
                <form action="../../../server/api/auth/register.php" method="POST" class="auth-form" id="register-form">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <div class="form-group">
                        <label for="fullname">Full Name</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">person</span>
                            <input type="text" id="fullname" name="fullname" placeholder="John Doe" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">mail</span>
                            <input type="email" id="email" name="email" placeholder="john@example.com" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="password">Password</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">lock</span>
                            <input type="password" id="password" name="password" placeholder="••••••••" required>
                            <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" tabindex="-1">
                                <span class="material-symbols-rounded">visibility</span>
                            </button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="confirm_password">Confirm Password</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">lock_reset</span>
                            <input type="password" id="confirm_password" name="confirm_password" placeholder="••••••••" required>
                            <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" tabindex="-1">
                                <span class="material-symbols-rounded">visibility</span>
                            </button>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">Sign Up</button>
                    <p class="auth-footer">
                        Already have an account? <a href="login.php">Login here</a>
                    </p>
                </form>
            </div>
        </div>
    </div>
</div>
<script src="../../assets/js/utils/auth.js"></script>
<?php include __DIR__ . '/../../includes/footer.php'; ?>
