<?php
$clientRoot = dirname(__DIR__);
$currentScriptDir = dirname($_SERVER['SCRIPT_FILENAME']);
$clientRoot = str_replace('\\', '/', realpath($clientRoot));
$currentScriptDir = str_replace('\\', '/', realpath($currentScriptDir));
$relativePrefix = '';
if (strpos($currentScriptDir, $clientRoot) === 0) {
    $subPath = substr($currentScriptDir, strlen($clientRoot));
    $depth = substr_count(trim($subPath, '/'), '/');
    if (trim($subPath, '/') !== '') {
        $depth += 1;
    }
    $relativePrefix = str_repeat('../', $depth);
}
// $relativePrefix points to the client/ root from current page.
// server/ is a sibling of client/, so we need one extra level up.
$serverApiRoot = $relativePrefix . '../server/api/';
$scriptName = $_SERVER['SCRIPT_NAME'];
$scriptParts = explode('/', trim($scriptName, '/'));
$partsToKeep = count($scriptParts) - ($depth + 1);
$siteRootUrl = '/';
if ($partsToKeep > 0) {
    $siteRootUrl = '/' . implode('/', array_slice($scriptParts, 0, $partsToKeep)) . '/';
}
if (session_status() === PHP_SESSION_NONE) {
    $utilsPath = dirname(__DIR__, 2) . '/server/helpers/utils.php';
    if (file_exists($utilsPath)) {
        require_once $utilsPath;
        secureSessionStart();
    } else {
        session_start();
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo isset($pageTitle) ? $pageTitle : 'The Mobile Store'; ?></title>
    <meta name="description" content="<?php echo isset($pageDescription) ? $pageDescription : 'Your premier destination for the latest premium smartphones, smartwatches, and mobile accessories. Shop flagship devices from Google, Samsung, Apple and more.'; ?>">
    <meta name="csrf-token" content="<?php echo generateCSRFToken(); ?>">
    <meta name="site-root" content="<?php echo $siteRootUrl; ?>">
    <meta name="server-api-root" content="<?php echo rtrim($siteRootUrl, '/') . '/../server/api/'; ?>">
    <link rel="shortcut icon" href="<?php echo $relativePrefix; ?>assets/media/logo/favicon.png" type="image/x-icon">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:ROND,opsz,wdth,wght@0..100,6..144,25..151,1..1000&display=swap"
        rel="stylesheet">
    <link rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" />
    <link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/style.css">
    <script>
    function togglePasswordVisibility(target) {
        if (!target) return;
        var btn = target.closest ? target.closest('.password-toggle-btn') : target;
        if (!btn) btn = target;
        var wrapper = btn.closest ? btn.closest('.input-wrapper') : btn.parentElement;
        var input = wrapper ? wrapper.querySelector('input') : null;
        if (input) {
            var icon = btn.querySelector('.material-symbols-rounded');
            var isPassword = (input.type === 'password');
            var newType = isPassword ? 'text' : 'password';
            input.type = newType;
            input.setAttribute('type', newType);
            if (icon) {
                icon.textContent = isPassword ? 'visibility_off' : 'visibility';
            }
            btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
        }
    }
    document.addEventListener('click', function(e) {
        var toggleBtn = e.target.closest ? e.target.closest('.password-toggle-btn') : null;
        if (toggleBtn) {
            e.preventDefault();
            togglePasswordVisibility(toggleBtn);
        }
    });
    </script>
</head>
<body>
    <a href="#main-content" class="skip-to-content">Skip to main content</a>
    <?php if (!isset($hideNavbar) || !$hideNavbar): ?>
        <header class="header">
            <nav class="navbar">
                <div class="nav-left">
                    <img src="<?php echo $relativePrefix; ?>assets/media/logo/logo.png" alt="The Mobile Store Logo">
                    <a href="<?php echo $relativePrefix; ?>index.php" aria-label="The Mobile Store Homepage">
                        The Mobile Store
                    </a>
                </div>
                <div class="nav-right">
                    <form action="<?php echo $relativePrefix; ?>views/products/index.php" method="GET" class="search-form-wrapper" role="search">
                        <input type="text" name="search" class="search-input" placeholder="Search..." autocomplete="off"
                            aria-label="Search products"
                            value="<?php echo isset($_GET['search']) ? sanitizeInput($_GET['search']) : ''; ?>">
                        <button type="submit" class="search-submit-btn" title="Search" aria-label="Submit Search">
                            <span class="material-symbols-rounded">
                                search
                            </span>
                        </button>
                    </form>
                    <ul class="nav-menu">
                        <li>
                            <a href="<?php echo $relativePrefix; ?>index.php" class="nav-btn" title="Home" aria-label="Home Page">
                                <span class="material-symbols-rounded">
                                    home
                                </span>
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/products/index.php?category=phones" class="nav-btn" title="Smartphones" aria-label="Smartphones Category">
                                <span class="material-symbols-rounded">
                                    smartphone
                                </span>
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/products/index.php?category=watches" class="nav-btn" title="Watches & Accessories" aria-label="Watches & Accessories Category">
                                <span class="material-symbols-rounded">
                                    watch
                                </span>
                            </a>
                        </li>
                    </ul>
                    <a href="<?php echo $relativePrefix; ?>views/cart/index.php" class="nav-btn cart-btn" title="Shopping Cart" aria-label="View Shopping Cart">
                        <span class="material-symbols-rounded">shopping_cart</span>
                    </a>
                    <?php if (isset($_SESSION['user_id'])): ?>
                        <div class="profile-container">
                            <button class="nav-btn user-btn" id="avatarBtn" title="Account Settings" aria-label="Account Settings">
                                <span class="material-symbols-rounded">account_circle</span>
                            </button>
                            <div class="profile-dropdown" id="profileDropdown">
                                <div class="dropdown-header">
                                    <p class="user-name"><?php echo sanitizeInput($_SESSION['full_name']); ?></p>
                                    <p class="user-email"><?php echo sanitizeInput($_SESSION['email']); ?></p>
                                </div>
                                <hr class="dropdown-divider">
                                <?php if (isset($_SESSION['is_admin']) && $_SESSION['is_admin'] == 1): ?>
                                    <a href="<?php echo $relativePrefix; ?>views/admin/dashboard.php" class="dropdown-item">
                                        <span class="material-symbols-rounded">
                                            admin_panel_settings
                                        </span> Admin Panel
                                    </a>
                                    <hr class="dropdown-divider">
                                <?php endif; ?>
                                <a href="<?php echo $relativePrefix; ?>views/user/profile.php" class="dropdown-item">
                                    <span class="material-symbols-rounded">person</span> My Profile
                                </a>
                                <hr class="dropdown-divider">
                                <a href="<?php echo $serverApiRoot; ?>auth/logout.php" class="dropdown-item logout-link">
                                    <span class="material-symbols-rounded">logout</span> Sign Out
                                </a>
                            </div>
                        </div>
                    <?php else: ?>
                        <a href="<?php echo $relativePrefix; ?>views/user/login.php" class="nav-btn user-btn" title="Sign In" aria-label="Sign In">
                            <span class="material-symbols-rounded">account_circle</span>
                        </a>
                    <?php endif; ?>
                    <button class="nav-btn mobile-menu-btn" id="menuToggleBtn" aria-label="Toggle navigation drawer" aria-expanded="false">
                        <span class="material-symbols-rounded">menu</span>
                    </button>
                </div>
            </nav>
            <div class="mobile-drawer-overlay" id="drawerOverlay"></div>
            <div class="mobile-drawer" id="mobileDrawer" aria-hidden="true">
                <div class="drawer-header">
                    <div class="drawer-brand">
                        <img src="<?php echo $relativePrefix; ?>assets/media/logo/logo.png" alt="Logo">
                        <span>The Mobile Store</span>
                    </div>
                    <button class="drawer-close-btn" id="drawerCloseBtn" aria-label="Close menu">
                        <span class="material-symbols-rounded">close</span>
                    </button>
                </div>
                <div class="drawer-body">
                    <form action="<?php echo $relativePrefix; ?>views/products/index.php" method="GET" class="drawer-search-form">
                        <input type="text" name="search" class="drawer-search-input" placeholder="Search products..." autocomplete="off">
                        <button type="submit" class="drawer-search-btn" aria-label="Search">
                            <span class="material-symbols-rounded">search</span>
                        </button>
                    </form>
                    <ul class="drawer-menu-list">
                        <li>
                            <a href="<?php echo $relativePrefix; ?>index.php" class="drawer-link">
                                <span class="material-symbols-rounded">home</span> Home
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/products/index.php" class="drawer-link">
                                <span class="material-symbols-rounded">storefront</span> All Products
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/products/index.php?category=phones" class="drawer-link">
                                <span class="material-symbols-rounded">smartphone</span> Smartphones
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/products/index.php?category=watches" class="drawer-link">
                                <span class="material-symbols-rounded">watch</span> Watches & Accessories
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>views/cart/index.php" class="drawer-link">
                                <span class="material-symbols-rounded">shopping_cart</span> Shopping Cart
                            </a>
                        </li>
                        <?php if (isset($_SESSION['user_id'])): ?>
                            <li>
                                <a href="<?php echo $relativePrefix; ?>views/user/profile.php" class="drawer-link">
                                    <span class="material-symbols-rounded">person</span> My Profile
                                </a>
                            </li>
                            <?php if (isset($_SESSION['is_admin']) && $_SESSION['is_admin'] == 1): ?>
                                <li>
                                    <a href="<?php echo $relativePrefix; ?>views/admin/dashboard.php" class="drawer-link">
                                        <span class="material-symbols-rounded">admin_panel_settings</span> Admin Panel
                                    </a>
                                </li>
                            <?php endif; ?>
                            <li>
                                <a href="<?php echo $serverApiRoot; ?>auth/logout.php" class="drawer-link drawer-logout">
                                    <span class="material-symbols-rounded">logout</span> Sign Out
                                </a>
                            </li>
                        <?php else: ?>
                            <li>
                                <a href="<?php echo $relativePrefix; ?>views/user/login.php" class="drawer-link">
                                    <span class="material-symbols-rounded">account_circle</span> Sign In
                                </a>
                            </li>
                            <li>
                                <a href="<?php echo $relativePrefix; ?>views/user/register.php" class="drawer-link">
                                    <span class="material-symbols-rounded">person_add</span> Register
                                </a>
                            </li>
                        <?php endif; ?>
                    </ul>
                </div>
            </div>
        </header>
    <?php endif; ?>
