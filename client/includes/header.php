<?php
// Calculate relative path offset from current script to client root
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

// Compute Site Root URL dynamically based on depth
$scriptName = $_SERVER['SCRIPT_NAME'];
$scriptParts = explode('/', trim($scriptName, '/'));
$partsToKeep = count($scriptParts) - ($depth + 1);
$siteRootUrl = '/';
if ($partsToKeep > 0) {
    $siteRootUrl = '/' . implode('/', array_slice($scriptParts, 0, $partsToKeep)) . '/';
}

// Ensure secure session is started to load user details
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
    <meta name="csrf-token" content="<?php echo generateCSRFToken(); ?>">
    <meta name="site-root" content="<?php echo $siteRootUrl; ?>">

    <link rel="shortcut icon" href="<?php echo $relativePrefix; ?>assets/media/logo/logo(1).png" type="image/x-icon">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Geist+Mono:ital,wght@0,100..900;1,100..900&family=Google+Sans+Flex:ROND,opsz,wdth,wght@0..100,6..144,25..151,1..1000&display=swap"
        rel="stylesheet">

    <link rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" />

    <link rel="stylesheet" href="<?php echo $relativePrefix; ?>assets/css/style.css">
</head>

<body>

    <?php if (!isset($hideNavbar) || !$hideNavbar): ?>
        <header class="header">
            <nav class="navbar">
                <div class="nav-left">
                    <img src="<?php echo $relativePrefix; ?>assets/media/logo/logo(2).png" alt="Logo">

                    <a href="<?php echo $relativePrefix; ?>index.php">
                        The Mobile Store
                    </a>
                </div>

                <div class="nav-right">
                    <!-- Circular Expandable Search Bar -->
                    <form action="<?php echo $relativePrefix; ?>products/index.php" method="GET" class="search-form-wrapper">
                        <input type="text" name="search" class="search-input" placeholder="Search..." autocomplete="off"
                            value="<?php echo isset($_GET['search']) ? sanitizeInput($_GET['search']) : ''; ?>">

                        <button type="submit" class="search-submit-btn" title="Search">
                            <span class="material-symbols-rounded">
                                search
                            </span>
                        </button>
                    </form>

                    <!-- Navigation Category Links -->
                    <ul class="nav-menu">
                        <li>
                            <a href="<?php echo $relativePrefix; ?>index.php" class="nav-btn" title="Home">
                                <span class="material-symbols-rounded">
                                    home
                                </span>
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>products/index.php?category=phones" class="nav-btn" title="Phones">
                                <span class="material-symbols-rounded">
                                    mobile_3
                                </span>
                            </a>
                        </li>
                        <li>
                            <a href="<?php echo $relativePrefix; ?>products/index.php?category=watches" class="nav-btn" title="Watches">
                                <span class="material-symbols-rounded">
                                    watch
                                </span>
                            </a>
                        </li>
                    </ul>

                    <!-- Cart Button -->
                    <a href="<?php echo $relativePrefix; ?>cart/index.php" class="nav-btn cart-btn" title="Shopping Cart">
                        <span class="material-symbols-rounded">shopping_cart</span>
                    </a>

                    <!-- User Profile / Sign In -->
                    <?php if (isset($_SESSION['user_id'])): ?>
                        <div class="profile-container">
                            <button class="nav-btn user-btn" id="avatarBtn" title="Account Settings">
                                <span class="material-symbols-rounded">account_circle</span>
                            </button>

                            <div class="profile-dropdown" id="profileDropdown">
                                <div class="dropdown-header">
                                    <p class="user-name"><?php echo sanitizeInput($_SESSION['full_name']); ?></p>

                                    <p class="user-email"><?php echo sanitizeInput($_SESSION['email']); ?></p>
                                </div>

                                <hr class="dropdown-divider">

                                <?php if (isset($_SESSION['is_admin']) && $_SESSION['is_admin'] == 1): ?>
                                    <a href="<?php echo $relativePrefix; ?>admin/dashboard.php" class="dropdown-item">
                                        <span class="material-symbols-rounded">
                                            admin_panel_settings
                                        </span> Admin Panel
                                    </a>
                                    <hr class="dropdown-divider">
                                <?php endif; ?>

                                <a href="<?php echo $relativePrefix; ?>user/profile.php" class="dropdown-item">
                                    <span class="material-symbols-rounded">person</span> My Profile
                                </a>
                                <hr class="dropdown-divider">

                                <a href="<?php echo $relativePrefix; ?>api/auth/logout.php" class="dropdown-item logout-link">
                                    <span class="material-symbols-rounded">logout</span> Sign Out
                                </a>
                            </div>
                        </div>
                    <?php else: ?>
                        <a href="<?php echo $relativePrefix; ?>user/login.php" class="nav-btn user-btn" title="Sign In">
                            <span class="material-symbols-rounded">account_circle</span>
                        </a>
                    <?php endif; ?>
                </div>
            </nav>
        </header>
    <?php endif; ?>