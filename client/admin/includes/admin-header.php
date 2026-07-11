<?php
// Calculate relative path offset from current script to client root
$clientRoot = dirname(__DIR__, 2);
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

// Ensure session is active
if (session_status() === PHP_SESSION_NONE) {
    $utilsPath = dirname(__DIR__, 3) . '/server/helpers/utils.php';
    if (file_exists($utilsPath)) {
        require_once $utilsPath;
        secureSessionStart();
    } else {
        session_start();
    }
}

// Check admin authorization
if (!isset($_SESSION['user_id']) || !isset($_SESSION['is_admin']) || $_SESSION['is_admin'] !== 1) {
    header("Location: " . $relativePrefix . "user/login.php");
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="<?php echo generateCSRFToken(); ?>">
    <title><?php echo isset($pageTitle) ? $pageTitle : 'Admin Dashboard'; ?> - The Mobile Store</title>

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
    <div class="admin-layout-wrapper">
        <!-- Sidebar -->
        <aside class="admin-sidebar">
            <div class="admin-sidebar-top">
                <a href="<?php echo $relativePrefix; ?>index.php" class="admin-brand">
                    <img src="<?php echo $relativePrefix; ?>assets/media/logo/logo(2).png" alt="Logo">
                    <span>The Mobile Store</span>
                </a>

                <nav class="admin-nav">
                    <ul class="admin-nav-list">
                        <li class="admin-nav-item" data-page="dashboard">
                            <a href="<?php echo $relativePrefix; ?>admin/dashboard.php">
                                <span class="material-symbols-rounded">dashboard</span>
                                Dashboard
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="products">
                            <a href="<?php echo $relativePrefix; ?>admin/products/">
                                <span class="material-symbols-rounded">inventory_2</span>
                                Products
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="orders">
                            <a href="<?php echo $relativePrefix; ?>admin/orders/">
                                <span class="material-symbols-rounded">shopping_bag</span>
                                Orders
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="users">
                            <a href="<?php echo $relativePrefix; ?>admin/users/">
                                <span class="material-symbols-rounded">group</span>
                                Users
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="brands">
                            <a href="<?php echo $relativePrefix; ?>admin/brands/">
                                <span class="material-symbols-rounded">category</span>
                                Brands
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="categories">
                            <a href="<?php echo $relativePrefix; ?>admin/categories/">
                                <span class="material-symbols-rounded">widgets</span>
                                Categories
                            </a>
                        </li>
                        <li class="admin-nav-item" data-page="reviews">
                            <a href="<?php echo $relativePrefix; ?>admin/reviews/">
                                <span class="material-symbols-rounded">reviews</span>
                                Reviews
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>

            <div class="admin-sidebar-footer">
                <div class="admin-nav-item">
                    <a href="<?php echo $relativePrefix; ?>index.php">
                        <span class="material-symbols-rounded">arrow_back</span>
                        Back to Store
                    </a>
                </div>
                <div class="admin-nav-item">
                    <a href="<?php echo $relativePrefix; ?>api/auth/logout.php">
                        <span class="material-symbols-rounded">logout</span>
                        Sign Out
                    </a>
                </div>
            </div>
        </aside>

        <!-- Main Content Area -->
        <div class="admin-main">
            <!-- Top Header Bar -->
            <header class="admin-top-bar">
                <div class="admin-breadcrumb">
                    <a href="<?php echo $relativePrefix; ?>admin/dashboard.php">Admin</a>
                    <span class="admin-breadcrumb-separator">/</span>
                    <span
                        class="admin-breadcrumb-current"><?php echo isset($pageName) ? $pageName : 'Dashboard'; ?></span>
                </div>
            </header>
            <main class="admin-content-container">