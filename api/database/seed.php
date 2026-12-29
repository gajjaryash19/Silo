<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

$args = array_slice($argv, 1);
$downloadOnly = in_array('--download-only', $args, true);
$skipDownload = in_array('--skip-download', $args, true);
$generateSql = in_array('--generate-sql', $args, true);
$syncImages = in_array('--sync-images', $args, true);

$data = require __DIR__ . '/seed_data.php';
$uploadRoot = dirname(__DIR__) . '/uploads/products';

function ensureImageDownloaded(string $url, string $destPath): array
{
    if (is_file($destPath) && filesize($destPath) > 2048 && @getimagesize($destPath) !== false) {
        return ['status' => 'cached', 'bytes' => filesize($destPath), 'info' => getimagesize($destPath)];
    }

    $dir = dirname($destPath);
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        return ['status' => 'error', 'error' => "Failed to create directory: $dir"];
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => [
            'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept: image/png,image/jpeg;q=0.5',
        ],
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);

    if ($body === false || $code !== 200 || strlen($body) < 1024) {
        return ['status' => 'error', 'error' => "HTTP $code ($err) bytes=" . strlen((string)$body)];
    }

    $tmp = $destPath . '.tmp';
    file_put_contents($tmp, $body);
    $info = @getimagesize($tmp);
    if ($info === false) {
        @unlink($tmp);
        return ['status' => 'error', 'error' => 'Downloaded content is not a valid image'];
    }
    $ext = strtolower(pathinfo($destPath, PATHINFO_EXTENSION));
    $expectedMime = $ext === 'png' ? 'image/png' : ($ext === 'jpg' || $ext === 'jpeg' ? 'image/jpeg' : null);
    if ($expectedMime !== null && ($info['mime'] ?? '') !== $expectedMime) {
        @unlink($tmp);
        return ['status' => 'error', 'error' => "MIME mismatch: got {$info['mime']}, expected {$expectedMime}"];
    }
    rename($tmp, $destPath);
    return ['status' => 'downloaded', 'bytes' => strlen($body), 'info' => $info];
}

function sqlLiteral(mixed $value): string
{
    if ($value === null) {
        return 'NULL';
    }
    if (is_bool($value)) {
        return $value ? 'TRUE' : 'FALSE';
    }
    if (is_int($value) || is_float($value)) {
        return (string)$value;
    }
    return "'" . str_replace("'", "''", (string)$value) . "'";
}

function writeSeedSql(array $data, string $path): void
{
    $lines = [];
    $lines[] = '-- ============================================================';
    $lines[] = '-- The Mobile Store - Real 2026 Official Catalog Seed (PostgreSQL)';
    $lines[] = '-- Generated from api/database/seed_data.php';
    $lines[] = '-- Idempotent: safe to re-run without duplicating products.';
    $lines[] = '-- Requires downloaded assets under api/uploads/products/ (run seed.php --download-only).';
    $lines[] = '-- ============================================================';
    $lines[] = '';
    $lines[] = 'BEGIN;';
    $lines[] = '';

    foreach ($data['brands'] as $b) {
        $lines[] = sprintf(
            'INSERT INTO brands (brand_name, brand_logo_url) VALUES (%s, %s) ON CONFLICT (brand_name) DO NOTHING;',
            sqlLiteral($b['brand_name']),
            sqlLiteral($b['brand_logo_url'])
        );
    }
    $lines[] = '';

    foreach ($data['categories'] as $c) {
        $lines[] = sprintf(
            'INSERT INTO categories (category_name, description) VALUES (%s, %s) ON CONFLICT (category_name) DO NOTHING;',
            sqlLiteral($c['category_name']),
            sqlLiteral($c['description'])
        );
    }
    $lines[] = '';

    foreach ($data['products'] as $p) {
        $name = sqlLiteral($p['product_name']);
        $desc = sqlLiteral($p['description']);
        $brand = sqlLiteral($p['brand']);
        $cat = sqlLiteral($p['category']);
        $status = sqlLiteral($p['status']);
        $created = sqlLiteral($p['created_at']);
        $specs = sqlLiteral(json_encode($p['specifications'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) . '::jsonb';

        $lines[] = "-- {$p['brand']} :: {$p['product_name']}";
        $lines[] = "INSERT INTO products (product_name, description, brand_id, category_id, status, specifications, created_at)";
        $lines[] = "SELECT {$name}, {$desc}, (SELECT brand_id FROM brands WHERE brand_name = {$brand}), (SELECT category_id FROM categories WHERE category_name = {$cat}), {$status}, {$specs}, {$created}::timestamptz";
        $lines[] = "WHERE NOT EXISTS (";
        $lines[] = "    SELECT 1 FROM products p";
        $lines[] = "    JOIN brands b ON p.brand_id = b.brand_id";
        $lines[] = "    WHERE p.product_name = {$name} AND b.brand_name = {$brand}";
        $lines[] = ");";

        foreach ($p['variants'] as $v) {
            $lines[] = sprintf(
                "INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, price, stock_quantity) SELECT p.product_id, %s, %d, %d, %.2f, %d FROM products p JOIN brands b ON p.brand_id = b.brand_id WHERE p.product_name = %s AND b.brand_name = %s AND NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.product_id AND COALESCE(pv.color, '') = %s AND COALESCE(pv.storage_gb, 0) = %d AND COALESCE(pv.ram_gb, 0) = %d);",
                sqlLiteral($v['color']),
                (int)$v['storage_gb'],
                (int)$v['ram_gb'],
                (float)$v['price'],
                (int)$v['stock_quantity'],
                $name,
                $brand,
                sqlLiteral($v['color']),
                (int)$v['storage_gb'],
                (int)$v['ram_gb']
            );
        }

        foreach ($p['images'] as $img) {
            $lines[] = sprintf(
                "INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail) SELECT p.product_id, %s, %s, %s FROM products p JOIN brands b ON p.brand_id = b.brand_id WHERE p.product_name = %s AND b.brand_name = %s AND NOT EXISTS (SELECT 1 FROM product_color_images pci WHERE pci.product_id = p.product_id AND pci.color = %s AND pci.image_url = %s);",
                sqlLiteral($img['color']),
                sqlLiteral($img['file']),
                sqlLiteral((bool)$img['is_thumbnail']),
                $name,
                $brand,
                sqlLiteral($img['color']),
                sqlLiteral($img['file'])
            );
        }
        $lines[] = '';
    }

    foreach ($data['reviews'] as $r) {
        $pName = sqlLiteral($r['product_name']);
        $comment = sqlLiteral($r['comment']);
        $rating = (int)$r['rating'];
        $lines[] = "INSERT INTO reviews (product_id, user_id, rating, comment, status)";
        $lines[] = "SELECT p.product_id, u.id, {$rating}, {$comment}, 'approved'";
        $lines[] = "FROM products p";
        $lines[] = "CROSS JOIN (SELECT id FROM users ORDER BY (email = 'yash@gmail.com') DESC, is_admin ASC, id ASC LIMIT 1) u";
        $lines[] = "WHERE p.product_name = {$pName}";
        $lines[] = "AND NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.product_id = p.product_id AND rv.user_id = u.id AND rv.comment = {$comment});";
    }
    $lines[] = '';

    foreach ([
        ['brands', 'brand_id'],
        ['categories', 'category_id'],
        ['products', 'product_id'],
        ['product_variants', 'variant_id'],
        ['product_color_images', 'image_id'],
        ['reviews', 'review_id'],
    ] as [$tbl, $pk]) {
        $lines[] = "SELECT setval(pg_get_serial_sequence('{$tbl}', '{$pk}'), COALESCE((SELECT MAX({$pk}) FROM {$tbl}), 1));";
    }
    $lines[] = '';
    $lines[] = 'COMMIT;';
    $lines[] = '';

    file_put_contents($path, implode("\n", $lines));
}

if ($generateSql) {
    $sqlPath = __DIR__ . '/seed.sql';
    writeSeedSql($data, $sqlPath);
    echo "Generated {$sqlPath}\n";
    if (!$downloadOnly && in_array('--sql-only', $args, true)) {
        exit(0);
    }
}

$downloadFailed = 0;
if (!$skipDownload) {
    $dlCount = 0;
    $cachedCount = 0;
    foreach ($data['products'] as $p) {
        foreach ($p['images'] as $img) {
            $dest = $uploadRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $img['file']);
            $res = ensureImageDownloaded($img['source_url'], $dest);
            if ($res['status'] === 'error') {
                $downloadFailed++;
                fwrite(STDERR, "[FAIL] {$img['file']}: {$res['error']}\n");
            } else {
                $mime = $res['info']['mime'] ?? 'unknown';
                $w = $res['info'][0] ?? 0;
                $h = $res['info'][1] ?? 0;
                if ($res['status'] === 'downloaded') {
                    $dlCount++;
                    echo "[DL] {$img['file']} ({$w}x{$h}, {$mime}, {$res['bytes']} bytes)\n";
                } else {
                    $cachedCount++;
                }
            }
        }
    }
    echo "Images summary: downloaded={$dlCount}, cached={$cachedCount}, failed={$downloadFailed}\n";
    if ($downloadFailed > 0) {
        exit(1);
    }
}

if ($downloadOnly) {
    exit(0);
}

require_once dirname(__DIR__) . '/config/database.php';
$db = getDatabaseConnection();

$db->beginTransaction();
try {
    $brandStmt = $db->prepare('INSERT INTO brands (brand_name, brand_logo_url) VALUES (:name, :logo) ON CONFLICT (brand_name) DO NOTHING');
    foreach ($data['brands'] as $b) {
        $brandStmt->execute(['name' => $b['brand_name'], 'logo' => $b['brand_logo_url']]);
    }

    $catStmt = $db->prepare('INSERT INTO categories (category_name, description) VALUES (:name, :desc) ON CONFLICT (category_name) DO NOTHING');
    foreach ($data['categories'] as $c) {
        $catStmt->execute(['name' => $c['category_name'], 'desc' => $c['description']]);
    }

    $brandIds = $db->query('SELECT brand_name, brand_id FROM brands')->fetchAll(PDO::FETCH_KEY_PAIR);
    $catIds = $db->query('SELECT category_name, category_id FROM categories')->fetchAll(PDO::FETCH_KEY_PAIR);

    $findProd = $db->prepare('SELECT product_id FROM products WHERE product_name = :name AND brand_id = :bid LIMIT 1');
    $insProd = $db->prepare('
        INSERT INTO products (product_name, description, brand_id, category_id, status, specifications, created_at)
        VALUES (:name, :desc, :bid, :cid, :status, :specs::jsonb, :created::timestamptz)
        RETURNING product_id
    ');
    $checkVar = $db->prepare("
        SELECT 1 FROM product_variants
        WHERE product_id = :pid AND COALESCE(color, '') = :color AND COALESCE(storage_gb, 0) = :storage AND COALESCE(ram_gb, 0) = :ram
        LIMIT 1
    ");
    $insVar = $db->prepare('
        INSERT INTO product_variants (product_id, color, storage_gb, ram_gb, price, stock_quantity)
        VALUES (:pid, :color, :storage, :ram, :price, :stock)
    ');
    $delImgs = $db->prepare('DELETE FROM product_color_images WHERE product_id = :pid');
    $checkImg = $db->prepare('
        SELECT 1 FROM product_color_images
        WHERE product_id = :pid AND color = :color AND image_url = :url
        LIMIT 1
    ');
    $insImg = $db->prepare('
        INSERT INTO product_color_images (product_id, color, image_url, is_thumbnail)
        VALUES (:pid, :color, :url, :is_thumb)
    ');

    $prodInserted = 0;
    $prodExisting = 0;
    $varInserted = 0;
    $imgInserted = 0;

    foreach ($data['products'] as $p) {
        $bid = (int)($brandIds[$p['brand']] ?? 0);
        $cid = (int)($catIds[$p['category']] ?? 0);
        if ($bid <= 0 || $cid <= 0) {
            throw new RuntimeException("Missing brand or category mapping for {$p['product_name']}");
        }

        $findProd->execute(['name' => $p['product_name'], 'bid' => $bid]);
        $pid = (int)$findProd->fetchColumn();
        if ($pid > 0) {
            $prodExisting++;
        } else {
            $insProd->execute([
                'name' => $p['product_name'],
                'desc' => $p['description'],
                'bid' => $bid,
                'cid' => $cid,
                'status' => $p['status'],
                'specs' => json_encode($p['specifications'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                'created' => $p['created_at'],
            ]);
            $pid = (int)$insProd->fetchColumn();
            $prodInserted++;
        }

        foreach ($p['variants'] as $v) {
            $checkVar->execute([
                'pid' => $pid,
                'color' => $v['color'],
                'storage' => (int)$v['storage_gb'],
                'ram' => (int)$v['ram_gb'],
            ]);
            if (!$checkVar->fetchColumn()) {
                $insVar->execute([
                    'pid' => $pid,
                    'color' => $v['color'],
                    'storage' => (int)$v['storage_gb'],
                    'ram' => (int)$v['ram_gb'],
                    'price' => (float)$v['price'],
                    'stock' => (int)$v['stock_quantity'],
                ]);
                $varInserted++;
            }
        }

        if ($syncImages) {
            $delImgs->execute(['pid' => $pid]);
        }

        foreach ($p['images'] as $img) {
            $checkImg->execute([
                'pid' => $pid,
                'color' => $img['color'],
                'url' => $img['file'],
            ]);
            if (!$checkImg->fetchColumn()) {
                $insImg->bindValue('pid', $pid, PDO::PARAM_INT);
                $insImg->bindValue('color', $img['color']);
                $insImg->bindValue('url', $img['file']);
                $insImg->bindValue('is_thumb', (bool)$img['is_thumbnail'], PDO::PARAM_BOOL);
                $insImg->execute();
                $imgInserted++;
            }
        }
    }

    $reviewerId = (int)$db->query("SELECT id FROM users ORDER BY (email = 'yash@gmail.com') DESC, is_admin ASC, id ASC LIMIT 1")->fetchColumn();
    $revInserted = 0;
    if ($reviewerId > 0) {
        $findByName = $db->prepare('SELECT product_id FROM products WHERE product_name = :name LIMIT 1');
        $checkRev = $db->prepare('SELECT 1 FROM reviews WHERE product_id = :pid AND user_id = :uid AND comment = :comment LIMIT 1');
        $insRev = $db->prepare("INSERT INTO reviews (product_id, user_id, rating, comment, status) VALUES (:pid, :uid, :rating, :comment, 'approved')");
        foreach ($data['reviews'] as $r) {
            $findByName->execute(['name' => $r['product_name']]);
            $pid = (int)$findByName->fetchColumn();
            if ($pid <= 0) {
                continue;
            }
            $checkRev->execute(['pid' => $pid, 'uid' => $reviewerId, 'comment' => $r['comment']]);
            if (!$checkRev->fetchColumn()) {
                $insRev->execute([
                    'pid' => $pid,
                    'uid' => $reviewerId,
                    'rating' => (int)$r['rating'],
                    'comment' => $r['comment'],
                ]);
                $revInserted++;
            }
        }
    }

    foreach ([
        ['brands', 'brand_id'],
        ['categories', 'category_id'],
        ['products', 'product_id'],
        ['product_variants', 'variant_id'],
        ['product_color_images', 'image_id'],
        ['reviews', 'review_id'],
    ] as [$tbl, $pk]) {
        $db->exec("SELECT setval(pg_get_serial_sequence('{$tbl}', '{$pk}'), COALESCE((SELECT MAX({$pk}) FROM {$tbl}), 1))");
    }

    $db->commit();
    echo "Seed complete: products_added={$prodInserted}, products_existing={$prodExisting}, variants_added={$varInserted}, images_added={$imgInserted}, reviews_added={$revInserted}\n";
} catch (Throwable $e) {
    $db->rollBack();
    fwrite(STDERR, 'Seed failed: ' . $e->getMessage() . "\n");
    exit(1);
}
