<?php
require_once __DIR__ . '/../../../server/middleware/AuthMiddleware.php';
AuthMiddleware::requireAuth(false);
header("Location: profile.php?tab=order-history");
exit;
