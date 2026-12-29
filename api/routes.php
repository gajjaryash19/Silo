<?php
declare(strict_types=1);

/** @var Router $router */

$auth = AuthMiddleware::class;
$csrf = CsrfMiddleware::class;
$perm = static fn(string $key): PermissionMiddleware => new PermissionMiddleware($key);

// ── Public Catalog, Home, Discovery & SEO ───────────────────────────
$router->get('/home.php', [CatalogController::class, 'home']);
$router->get('/brands.php', [CatalogController::class, 'brands']);
$router->get('/categories.php', [CatalogController::class, 'categories']);
$router->get('/products.php', [CatalogController::class, 'products']);
$router->get('/compare.php', [CatalogController::class, 'getCompare']);
$router->post('/compare.php', [CatalogController::class, 'postCompare'], [$auth, $csrf]);
$router->get('/emi.php', [CheckoutController::class, 'emi']);
$router->get('/shipping.php', [ShippingController::class, 'shipping']);
$router->get('/sitemap.php', [ShippingController::class, 'sitemap']);
$router->get('/device-check.php', [DeviceSupportController::class, 'getDeviceCheck']);
$router->post('/device-check.php', [DeviceSupportController::class, 'postDeviceCheck'], [
    new RateLimitMiddleware('device_check', 30, 60, 'Too many device lookups. Please wait a minute and try again.'),
]);
$router->post('/contact.php', [DeviceSupportController::class, 'contact'], [
    new RateLimitMiddleware('contact', 5, 600, 'Too many messages sent recently. Please wait before trying again.'),
]);

// ── Authentication & OTP ────────────────────────────────────────────
$router->get('/auth/me.php', [AuthController::class, 'me']);
$router->post('/auth/register.php', [AuthController::class, 'register']);
$router->post('/auth/login.php', [AuthController::class, 'login']);
$router->post('/auth/logout.php', [AuthController::class, 'logout']);
$router->post('/auth/forgot-password.php', [AuthController::class, 'forgotPassword']);
$router->post('/auth/reset-password.php', [AuthController::class, 'resetPassword']);
$router->post('/auth/otp.php', [AuthController::class, 'otp'], [$auth, $csrf]);

// ── Customer Account ────────────────────────────────────────────────
$router->get('/user/profile.php', [AccountController::class, 'getProfile'], [$auth]);
$router->post('/user/profile.php', [AccountController::class, 'postProfile'], [$auth, $csrf]);
$router->get('/user/wishlist.php', [AccountController::class, 'getWishlist'], [$auth]);
$router->post('/user/wishlist.php', [AccountController::class, 'toggleWishlist'], [$auth, $csrf]);
$router->get('/addresses.php', [AccountController::class, 'getAddresses'], [$auth]);
$router->post('/addresses.php', [AccountController::class, 'postAddresses'], [$auth, $csrf]);
$router->get('/notifications.php', [AccountController::class, 'getNotifications'], [$auth]);
$router->post('/notifications.php', [AccountController::class, 'postNotifications'], [$auth, $csrf]);

// ── Cart, Reservations, Checkout, Orders, Returns, GST, Reviews ─────
$router->get('/cart.php', [CartController::class, 'getCart'], [$auth]);
$router->post('/cart.php', [CartController::class, 'postCart'], [$auth, $csrf]);
$router->get('/reservations.php', [CartController::class, 'getReservations'], [$auth]);
$router->post('/reservations.php', [CartController::class, 'postReservations'], [$auth, $csrf]);
$router->post('/coupons.php', [CheckoutController::class, 'validateCoupon'], [$auth, $csrf]);
$router->get('/gst.php', [CheckoutController::class, 'getGst'], [$auth]);
$router->post('/gst.php', [CheckoutController::class, 'postGst'], [$auth, $csrf]);
$router->post('/checkout.php', [CheckoutController::class, 'checkout'], [$auth, $csrf]);
$router->get('/orders.php', [OrderController::class, 'orders'], [$auth]);
$router->get('/returns.php', [OrderController::class, 'getReturns'], [$auth]);
$router->post('/returns.php', [OrderController::class, 'postReturns'], [$auth, $csrf]);
$router->post('/reviews.php', [ReviewController::class, 'submit'], [$auth, $csrf]);
$router->get('/support.php', [DeviceSupportController::class, 'getSupport'], [$auth]);
$router->post('/support.php', [DeviceSupportController::class, 'postSupport'], [$auth, $csrf]);

// ── Admin / Staff Operations ────────────────────────────────────────
$router->get('/admin/dashboard.php', [AdminSystemController::class, 'dashboard'], [$auth, $perm('dashboard.view')]);
$router->get('/admin/roles.php', [AdminSystemController::class, 'roles'], [$auth, $perm('roles.manage')]);
$router->get('/admin/users.php', [AdminSystemController::class, 'getUsers'], [$auth, $perm('users.view')]);
$router->post('/admin/users.php', [AdminSystemController::class, 'postUsers'], [$auth, $perm('roles.manage'), $csrf]);
$router->get('/admin/settings.php', [AdminSystemController::class, 'getSettings'], [$auth, $perm('settings.manage')]);
$router->post('/admin/settings.php', [AdminSystemController::class, 'postSettings'], [$auth, $perm('settings.manage'), $csrf]);

$router->get('/admin/brands.php', [AdminCatalogController::class, 'getBrands'], [$auth, $perm('brands.manage')]);
$router->add(['POST', 'DELETE'], '/admin/brands.php', [AdminCatalogController::class, 'postBrands'], [$auth, $perm('brands.manage'), $csrf]);
$router->get('/admin/categories.php', [AdminCatalogController::class, 'getCategories'], [$auth, $perm('categories.manage')]);
$router->add(['POST', 'DELETE'], '/admin/categories.php', [AdminCatalogController::class, 'postCategories'], [$auth, $perm('categories.manage'), $csrf]);
$router->get('/admin/products.php', [AdminCatalogController::class, 'getProducts'], [$auth, $perm('products.manage')]);
$router->post('/admin/products.php', [AdminCatalogController::class, 'postProducts'], [$auth, $perm('products.manage'), $csrf]);
$router->get('/admin/inventory.php', [AdminCatalogController::class, 'getInventory'], [$auth, $perm('inventory.manage')]);
$router->post('/admin/inventory.php', [AdminCatalogController::class, 'postInventory'], [$auth, $perm('inventory.manage'), $csrf]);

$router->get('/admin/orders.php', [AdminOrderController::class, 'getOrders'], [$auth, $perm('orders.manage')]);
$router->post('/admin/orders.php', [AdminOrderController::class, 'postOrders'], [$auth, $perm('orders.manage'), $csrf]);
$router->get('/admin/returns.php', [AdminOrderController::class, 'getReturns'], [$auth, $perm('returns.manage')]);
$router->post('/admin/returns.php', [AdminOrderController::class, 'postReturns'], [$auth, $perm('returns.manage'), $csrf]);
$router->get('/admin/reviews.php', [AdminOrderController::class, 'getReviews'], [$auth, $perm('reviews.moderate')]);
$router->post('/admin/reviews.php', [AdminOrderController::class, 'postReviews'], [$auth, $perm('reviews.moderate'), $csrf]);
$router->get('/admin/support.php', [AdminOrderController::class, 'getSupport'], [$auth, $perm('support.manage')]);
$router->post('/admin/support.php', [AdminOrderController::class, 'postSupport'], [$auth, $perm('support.manage'), $csrf]);

$router->get('/admin/emi.php', [AdminCommerceController::class, 'getEmi'], [$auth, $perm('emi.manage')]);
$router->post('/admin/emi.php', [AdminCommerceController::class, 'postEmi'], [$auth, $perm('emi.manage'), $csrf]);
$router->get('/admin/gst.php', [AdminCommerceController::class, 'getGst'], [$auth, $perm('gst.manage')]);
$router->post('/admin/gst.php', [AdminCommerceController::class, 'postGst'], [$auth, $perm('gst.manage'), $csrf]);
$router->get('/admin/promotions.php', [AdminCommerceController::class, 'getPromotions'], [$auth, $perm('promotions.manage')]);
$router->post('/admin/promotions.php', [AdminCommerceController::class, 'postPromotions'], [$auth, $perm('promotions.manage'), $csrf]);
$router->get('/admin/reports.php', [AdminCommerceController::class, 'reports'], [$auth, $perm('reports.export')]);
