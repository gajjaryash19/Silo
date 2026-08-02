<?php
$adminDir = str_replace('\\', '/', realpath(dirname(__DIR__)));
$currentScriptDir = str_replace('\\', '/', realpath(dirname($_SERVER['SCRIPT_FILENAME'])));
$adminPrefix = '';
if (strpos($currentScriptDir, $adminDir) === 0) {
    $subPath = substr($currentScriptDir, strlen($adminDir));
    $depth = substr_count(trim($subPath, '/'), '/');
    if (trim($subPath, '/') !== '') {
        $depth += 1;
    }
    $adminPrefix = str_repeat('../', $depth);
}
$clientPrefix = $adminPrefix . '../../';
$projectRoot  = $adminPrefix . '../../../';
if (session_status() === PHP_SESSION_NONE) {
    $utilsPath = dirname(__DIR__, 4) . '/server/helpers/utils.php';
    if (file_exists($utilsPath)) {
        require_once $utilsPath;
        secureSessionStart();
    } else {
        session_start();
    }
}
if (!isset($_SESSION['user_id']) || !isset($_SESSION['is_admin']) || $_SESSION['is_admin'] !== 1) {
    header("Location: " . $clientPrefix . "views/user/login.php");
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
    <link rel="shortcut icon" href="<?php echo $clientPrefix; ?>assets/media/logo/logo(1).png" type="image/x-icon">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:ROND,opsz,wdth,wght@0..100,6..144,25..151,1..1000&display=swap"
        rel="stylesheet">
    <link rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" />
    <link rel="stylesheet" href="<?php echo $clientPrefix; ?>assets/css/style.css">
    <link rel="stylesheet" href="<?php echo $clientPrefix; ?>assets/css/pages/admin.css?v=<?php echo time(); ?>">
</head>
<body>
    <div class="admin-layout-wrapper">
        <aside class="admin-sidebar">
            <div class="admin-sidebar-top">
                <a href="<?php echo $clientPrefix; ?>index.php" class="admin-brand">
                    <img src="<?php echo $clientPrefix; ?>assets/media/logo/logo(2).png" alt="Logo">
                    <span>The Mobile Store</span>
                </a>
                <nav class="admin-nav">
                    <ul class="admin-nav-list">
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Dashboard') ? 'active' : ''; ?>" data-page="dashboard">
                            <a href="<?php echo $adminPrefix; ?>dashboard.php">
                                <span class="material-symbols-rounded">dashboard</span>
                                Dashboard
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Products') ? 'active' : ''; ?>" data-page="products">
                            <a href="<?php echo $adminPrefix; ?>products/index.php">
                                <span class="material-symbols-rounded">inventory_2</span>
                                Products
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Orders') ? 'active' : ''; ?>" data-page="orders">
                            <a href="<?php echo $adminPrefix; ?>orders/index.php">
                                <span class="material-symbols-rounded">shopping_bag</span>
                                Orders
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Returns') ? 'active' : ''; ?>" data-page="returns">
                            <a href="<?php echo $adminPrefix; ?>returns/index.php">
                                <span class="material-symbols-rounded">assignment_return</span>
                                Returns
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Users') ? 'active' : ''; ?>" data-page="users">
                            <a href="<?php echo $adminPrefix; ?>users/index.php">
                                <span class="material-symbols-rounded">group</span>
                                Users
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Brands') ? 'active' : ''; ?>" data-page="brands">
                            <a href="<?php echo $adminPrefix; ?>brands/index.php">
                                <span class="material-symbols-rounded">category</span>
                                Brands
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Categories') ? 'active' : ''; ?>" data-page="categories">
                            <a href="<?php echo $adminPrefix; ?>categories/index.php">
                                <span class="material-symbols-rounded">widgets</span>
                                Categories
                            </a>
                        </li>
                        <li class="admin-nav-item <?php echo (isset($pageName) && $pageName === 'Reviews') ? 'active' : ''; ?>" data-page="reviews">
                            <a href="<?php echo $adminPrefix; ?>reviews/index.php">
                                <span class="material-symbols-rounded">reviews</span>
                                Reviews
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>
            <div class="admin-sidebar-footer">
                <div class="admin-nav-item">
                    <a href="<?php echo $clientPrefix; ?>index.php">
                        <span class="material-symbols-rounded">arrow_back</span>
                        Back to Store
                    </a>
                </div>
                <div class="admin-nav-item">
                    <a href="<?php echo $projectRoot; ?>server/api/auth/logout.php">
                        <span class="material-symbols-rounded">logout</span>
                        Sign Out
                    </a>
                </div>
            </div>
        </aside>
        <div class="admin-main">
            <header class="admin-top-bar">
                <div class="admin-breadcrumb">
                    <a href="<?php echo $adminPrefix; ?>dashboard.php">Admin</a>
                    <?php if (isset($pageName) && $pageName !== 'Dashboard'): ?>
                        <span class="admin-breadcrumb-separator">/</span>
                        <?php if (isset($pageTitle) && $pageTitle !== $pageName): ?>
                            <?php
                            $sectionUrl = strtolower($pageName);
                            $validSections = ['products', 'orders', 'returns', 'users', 'brands', 'categories', 'reviews'];
                            $sectionLink = in_array($sectionUrl, $validSections) ? $adminPrefix . $sectionUrl . '/index.php' : '#';
                            ?>
                            <a href="<?php echo $sectionLink; ?>"><?php echo htmlspecialchars($pageName, ENT_QUOTES, 'UTF-8'); ?></a>
                            <span class="admin-breadcrumb-separator">/</span>
                            <span class="admin-breadcrumb-current"><?php echo htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8'); ?></span>
                        <?php else: ?>
                            <span class="admin-breadcrumb-current"><?php echo htmlspecialchars($pageName, ENT_QUOTES, 'UTF-8'); ?></span>
                        <?php endif; ?>
                    <?php else: ?>
                        <span class="admin-breadcrumb-separator">/</span>
                        <span class="admin-breadcrumb-current">Dashboard</span>
                    <?php endif; ?>
                </div>
            </header>
            <main class="admin-content-container">
