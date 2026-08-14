<?php
require_once __DIR__ . '/../../../server/middleware/AuthMiddleware.php';
AuthMiddleware::requireGuest(false);
$selector = isset($_GET['selector']) ? sanitizeInput($_GET['selector']) : '';
$validator = isset($_GET['validator']) ? sanitizeInput($_GET['validator']) : '';
$hideNavbar = true;
$hideFooter = true;
$pageTitle = "Reset Password - The Mobile Store";
include __DIR__ . '/../../includes/header.php';
?>
<div class="form-page">
    <div class="form-container">
        <div class="form-left">
            <img src="../../assets/media/svg/forms/login.svg" alt="Reset password form svg">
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
                    <h2>Reset Password</h2>
                    <p>Enter your new password below to update your account access.</p>
                </div>
                <div id="alert-container">
                    <?php if (empty($selector) || empty($validator)): ?>
                        <div class="alert alert-error">
                            <span class="alert-icon">error</span>
                            <span>Invalid or expired password reset link. Please request a new one.</span>
                        </div>
                    <?php endif; ?>
                </div>
                <form action="../../../server/api/auth/reset-password.php" method="POST" class="auth-form" id="reset-password-form">
                    <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                    <input type="hidden" name="selector" value="<?php echo htmlspecialchars($selector, ENT_QUOTES, 'UTF-8'); ?>">
                    <input type="hidden" name="validator" value="<?php echo htmlspecialchars($validator, ENT_QUOTES, 'UTF-8'); ?>">
                    <div class="form-group">
                        <label for="password">New Password</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">lock</span>
                            <input type="password" id="password" name="password" placeholder="••••••••" required
                                   <?php echo (empty($selector) || empty($validator)) ? 'disabled' : ''; ?>>
                            <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" tabindex="-1" <?php echo (empty($selector) || empty($validator)) ? 'disabled' : ''; ?>>
                                <span class="material-symbols-rounded">visibility</span>
                            </button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="confirm_password">Confirm New Password</label>
                        <div class="input-wrapper">
                            <span class="material-symbols-rounded">lock_reset</span>
                            <input type="password" id="confirm_password" name="confirm_password" placeholder="••••••••" required
                                   <?php echo (empty($selector) || empty($validator)) ? 'disabled' : ''; ?>>
                            <button type="button" class="password-toggle-btn" aria-label="Toggle password visibility" tabindex="-1" <?php echo (empty($selector) || empty($validator)) ? 'disabled' : ''; ?>>
                                <span class="material-symbols-rounded">visibility</span>
                            </button>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary"
                            <?php echo (empty($selector) || empty($validator)) ? 'disabled' : ''; ?>>
                        Reset Password
                    </button>
                    <p class="auth-footer">
                        Back to <a href="login.php">Login</a>
                    </p>
                </form>
            </div>
        </div>
    </div>
</div>
<script src="../../assets/js/utils/auth.js"></script>
<?php include __DIR__ . '/../../includes/footer.php'; ?>
