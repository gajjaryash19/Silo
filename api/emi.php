<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/CommerceModel.php';

AuthMiddleware::requireMethod('GET');

try {
    $amount = isset($_GET['amount']) ? max(0, (float)$_GET['amount']) : 50000.0;
    $model = new CommerceModel();
    $plans = $model->getEligibleEmiPlans($amount);

    $db = getDatabaseConnection();
    $providers = $db->query('
        SELECT provider_id, provider_name, provider_code, provider_type
        FROM emi_providers
        WHERE is_active = TRUE
        ORDER BY provider_name ASC
    ')->fetchAll();

    jsonResponse(true, 'EMI plans loaded.', [
        'amount' => $amount,
        'plans' => $plans,
        'providers' => array_map(fn($p) => [
            'provider_id' => (int)$p['provider_id'],
            'provider_name' => $p['provider_name'],
            'provider_code' => $p['provider_code'],
            'provider_type' => $p['provider_type'],
        ], $providers),
    ]);
} catch (PDOException $e) {
    error_log('EMI API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to load EMI plans.', [], 500);
}
