<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('emi.manage');
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $providers = array_map(fn($p) => [
            'provider_id' => (int)$p['provider_id'],
            'provider_name' => $p['provider_name'],
            'provider_code' => $p['provider_code'],
            'provider_type' => $p['provider_type'],
            'is_active' => (bool)$p['is_active'],
        ], $db->query('SELECT * FROM emi_providers ORDER BY provider_name ASC')->fetchAll());

        $plans = array_map(fn($r) => [
            'plan_id' => (int)$r['plan_id'],
            'provider_id' => (int)$r['provider_id'],
            'provider_name' => $r['provider_name'],
            'provider_code' => $r['provider_code'],
            'provider_type' => $r['provider_type'],
            'label' => $r['label'] ?? '',
            'tenure_months' => (int)$r['tenure_months'],
            'is_no_cost' => (bool)$r['is_no_cost'],
            'annual_interest_rate' => (float)$r['annual_interest_rate'],
            'processing_fee' => (float)$r['processing_fee'],
            'min_order_amount' => (float)$r['min_order_amount'],
            'max_order_amount' => $r['max_order_amount'] !== null ? (float)$r['max_order_amount'] : null,
            'is_active' => (bool)$r['is_active'],
        ], $db->query('
            SELECT ep.*, p.provider_name, p.provider_code, p.provider_type
            FROM emi_plans ep
            INNER JOIN emi_providers p ON p.provider_id = ep.provider_id
            ORDER BY p.provider_name ASC, ep.tenure_months ASC
        ')->fetchAll());

        jsonResponse(true, 'EMI configuration loaded.', ['providers' => $providers, 'plans' => $plans]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'save_provider') {
        $id = (int)($data['provider_id'] ?? 0);
        $name = sanitizeText((string)($data['provider_name'] ?? ''));
        $code = strtoupper(preg_replace('/[^A-Za-z0-9_]/', '_', trim((string)($data['provider_code'] ?? ''))) ?: '');
        $type = trim((string)($data['provider_type'] ?? 'credit_card'));
        $active = filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if ($name === '' || $code === '' || !in_array($type, ['credit_card', 'debit_card', 'cardless'], true)) {
            jsonResponse(false, 'Provider name, code, and valid type are required.', [], 400);
        }
        if ($id > 0) {
            $stmt = $db->prepare('UPDATE emi_providers SET provider_name=:n, provider_code=:c, provider_type=:t, is_active=:a WHERE provider_id=:id');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $db->prepare('INSERT INTO emi_providers (provider_name, provider_code, provider_type, is_active) VALUES (:n, :c, :t, :a) RETURNING provider_id');
        }
        $stmt->bindValue('n', $name);
        $stmt->bindValue('c', $code);
        $stmt->bindValue('t', $type);
        $stmt->bindValue('a', $active, PDO::PARAM_BOOL);
        $stmt->execute();
        $outId = $id > 0 ? $id : (int)$stmt->fetchColumn();
        logActivity($actorId, 'emi_provider.saved', 'emi_provider', $outId, ['code' => $code]);
        jsonResponse(true, 'EMI provider saved.', ['provider_id' => $outId]);
    }

    if ($action === 'save_plan') {
        $id = (int)($data['plan_id'] ?? 0);
        $providerId = (int)($data['provider_id'] ?? 0);
        $label = sanitizeText((string)($data['label'] ?? ''));
        $tenure = (int)($data['tenure_months'] ?? 6);
        $isNoCost = filter_var($data['is_no_cost'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $rate = $isNoCost ? 0.0 : max(0.0, min(48.0, (float)($data['annual_interest_rate'] ?? 0)));
        $fee = max(0.0, (float)($data['processing_fee'] ?? 0));
        $minAmt = max(0.0, (float)($data['min_order_amount'] ?? 0));
        $maxAmt = isset($data['max_order_amount']) && $data['max_order_amount'] !== '' ? max(0.0, (float)$data['max_order_amount']) : null;
        $active = filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if ($providerId <= 0 || !in_array($tenure, [3, 6, 9, 12, 18, 24], true)) {
            jsonResponse(false, 'Select a valid provider and tenure (3, 6, 9, 12, 18, or 24 months).', [], 400);
        }
        if ($id > 0) {
            $stmt = $db->prepare('
                UPDATE emi_plans
                SET provider_id=:pid, label=:lbl, tenure_months=:ten, is_no_cost=:nc,
                    annual_interest_rate=:rate, processing_fee=:fee, min_order_amount=:min_a,
                    max_order_amount=:max_a, is_active=:act
                WHERE plan_id=:id
            ');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $db->prepare('
                INSERT INTO emi_plans (provider_id, label, tenure_months, is_no_cost, annual_interest_rate, processing_fee, min_order_amount, max_order_amount, is_active)
                VALUES (:pid, :lbl, :ten, :nc, :rate, :fee, :min_a, :max_a, :act)
                RETURNING plan_id
            ');
        }
        $stmt->bindValue('pid', $providerId, PDO::PARAM_INT);
        $stmt->bindValue('lbl', $label);
        $stmt->bindValue('ten', $tenure, PDO::PARAM_INT);
        $stmt->bindValue('nc', $isNoCost, PDO::PARAM_BOOL);
        $stmt->bindValue('rate', $rate);
        $stmt->bindValue('fee', $fee);
        $stmt->bindValue('min_a', $minAmt);
        $stmt->bindValue('max_a', $maxAmt, $maxAmt === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue('act', $active, PDO::PARAM_BOOL);
        $stmt->execute();
        $outId = $id > 0 ? $id : (int)$stmt->fetchColumn();
        logActivity($actorId, 'emi_plan.saved', 'emi_plan', $outId, ['tenure' => $tenure, 'no_cost' => $isNoCost]);
        jsonResponse(true, 'EMI plan saved.', ['plan_id' => $outId]);
    }

    if ($action === 'delete_plan') {
        $id = (int)($data['plan_id'] ?? 0);
        if ($id <= 0) jsonResponse(false, 'Invalid plan ID.', [], 400);
        $db->prepare('DELETE FROM emi_plans WHERE plan_id = :id')->execute(['id' => $id]);
        logActivity($actorId, 'emi_plan.deleted', 'emi_plan', $id);
        jsonResponse(true, 'EMI plan deleted.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Admin EMI error: ' . $e->getMessage());
    if ($e->getCode() === '23505') {
        jsonResponse(false, 'A provider with that name or code already exists.', [], 400);
    }
    jsonResponse(false, 'Database error while managing EMI plans.', [], 500);
}
