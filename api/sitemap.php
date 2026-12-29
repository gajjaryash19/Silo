<?php
require_once __DIR__ . '/config/database.php';

header('Content-Type: application/xml; charset=utf-8');
$base = rtrim(envValue('APP_BASE_URL', 'http://localhost:5173') ?: 'http://localhost:5173', '/');
$today = gmdate('Y-m-d');

$urls = [
    ['loc' => "{$base}/", 'priority' => '1.0'],
    ['loc' => "{$base}/products", 'priority' => '0.9'],
    ['loc' => "{$base}/compare", 'priority' => '0.7'],
    ['loc' => "{$base}/imei-checker", 'priority' => '0.8'],
    ['loc' => "{$base}/emi", 'priority' => '0.8'],
    ['loc' => "{$base}/track-order", 'priority' => '0.6'],
    ['loc' => "{$base}/about", 'priority' => '0.5'],
    ['loc' => "{$base}/contact", 'priority' => '0.5'],
    ['loc' => "{$base}/faq", 'priority' => '0.6'],
    ['loc' => "{$base}/policies", 'priority' => '0.4'],
];

try {
    $db = getDatabaseConnection();
    foreach ($db->query("SELECT slug FROM categories WHERE slug IS NOT NULL AND slug <> '' ORDER BY category_name")->fetchAll(PDO::FETCH_COLUMN) as $slug) {
        $urls[] = ['loc' => "{$base}/products?category=" . rawurlencode($slug), 'priority' => '0.8'];
    }
    foreach ($db->query("SELECT product_id FROM products WHERE LOWER(status) <> 'inactive' ORDER BY product_id")->fetchAll(PDO::FETCH_COLUMN) as $pid) {
        $urls[] = ['loc' => "{$base}/products/{$pid}", 'priority' => '0.7'];
    }
} catch (Throwable $e) {
    error_log('Sitemap error: ' . $e->getMessage());
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $u) {
    $loc = htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
    echo "  <url><loc>{$loc}</loc><lastmod>{$today}</lastmod><priority>{$u['priority']}</priority></url>\n";
}
echo '</urlset>';
