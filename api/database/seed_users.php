<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

require_once dirname(__DIR__) . '/config/database.php';

$args = array_slice($argv, 1);
$reset = in_array('--reset', $args, true);
$defaultPassword = envValue('SEED_USER_PASSWORD') ?: 'Silo@2026!';

$seedUsers = [
    [
        'full_name' => 'Silo Admin',
        'email' => 'admin@silo.local',
        'phone_number' => '9000000001',
        'role_key' => 'admin',
        'is_admin' => true,
    ],
    [
        'full_name' => 'Silo Product Manager',
        'email' => 'products@silo.local',
        'phone_number' => '9000000002',
        'role_key' => 'product_manager',
        'is_admin' => false,
    ],
    [
        'full_name' => 'Silo Order & Support',
        'email' => 'support@silo.local',
        'phone_number' => '9000000003',
        'role_key' => 'order_support_staff',
        'is_admin' => false,
    ],
    [
        'full_name' => 'Yash Gajjar',
        'email' => 'gajjaryash@gmail.com',
        'phone_number' => '9000000004',
        'role_key' => 'customer',
        'is_admin' => false,
    ],
];

$db = getDatabaseConnection();

$roles = $db->query('SELECT role_key, role_id FROM roles')->fetchAll(PDO::FETCH_KEY_PAIR);
foreach ($seedUsers as $u) {
    if (!isset($roles[$u['role_key']])) {
        fwrite(STDERR, "Missing role in roles table: {$u['role_key']}\n");
        exit(1);
    }
}

$passwordHash = password_hash($defaultPassword, PASSWORD_DEFAULT);

$db->beginTransaction();
try {
    $deletedUsers = 0;
    if ($reset) {
        $deletedUsers = $db->exec('DELETE FROM users');
        $db->exec("SELECT setval(pg_get_serial_sequence('users', 'id'), 1, false)");
    }

    $upsert = $db->prepare('
        INSERT INTO users (
            full_name, email, password, phone_number, address,
            role_id, is_admin, is_active,
            email_verified, email_verified_at,
            phone_verified, phone_verified_at
        )
        VALUES (
            :full_name, :email, :password, :phone_number, NULL,
            :role_id, :is_admin, TRUE,
            TRUE, CURRENT_TIMESTAMP,
            TRUE, CURRENT_TIMESTAMP
        )
        ON CONFLICT (email) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            password = EXCLUDED.password,
            phone_number = EXCLUDED.phone_number,
            role_id = EXCLUDED.role_id,
            is_admin = EXCLUDED.is_admin,
            is_active = TRUE,
            email_verified = TRUE,
            email_verified_at = COALESCE(users.email_verified_at, CURRENT_TIMESTAMP),
            phone_verified = TRUE,
            phone_verified_at = COALESCE(users.phone_verified_at, CURRENT_TIMESTAMP)
        RETURNING id, email
    ');

    $seeded = [];
    foreach ($seedUsers as $u) {
        $upsert->bindValue('full_name', $u['full_name']);
        $upsert->bindValue('email', strtolower($u['email']));
        $upsert->bindValue('password', $passwordHash);
        $upsert->bindValue('phone_number', $u['phone_number']);
        $upsert->bindValue('role_id', (int)$roles[$u['role_key']], PDO::PARAM_INT);
        $upsert->bindValue('is_admin', $u['is_admin'], PDO::PARAM_BOOL);
        $upsert->execute();
        $row = $upsert->fetch();
        $seeded[] = [
            'id' => (int)$row['id'],
            'email' => $row['email'],
            'role_key' => $u['role_key'],
        ];
    }

    $db->exec("SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1))");
    $db->commit();

    echo json_encode([
        'success' => true,
        'reset' => $reset,
        'deleted_users' => $deletedUsers,
        'seeded' => $seeded,
    ], JSON_PRETTY_PRINT) . "\n";
} catch (Throwable $e) {
    $db->rollBack();
    fwrite(STDERR, 'User seed failed: ' . $e->getMessage() . "\n");
    exit(1);
}
