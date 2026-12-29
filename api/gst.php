<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/CommerceModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $pStmt = $db->prepare('SELECT * FROM gst_details WHERE user_id = :uid ORDER BY is_default DESC, created_at DESC');
        $pStmt->execute(['uid' => $userId]);
        $profiles = array_map(fn($r) => [
            'gst_detail_id' => (int)$r['gst_detail_id'],
            'gstin' => $r['gstin'],
            'business_name' => $r['business_name'],
            'registered_address' => $r['registered_address'],
            'state_name' => $r['state_name'] ?? '',
            'state_code' => $r['state_code'] ?? '',
            'is_default' => (bool)$r['is_default'],
            'created_at' => $r['created_at'],
        ], $pStmt->fetchAll());

        $iStmt = $db->prepare('
            SELECT i.invoice_id, i.order_id, i.invoice_number, i.financial_year, i.invoice_date,
                   i.tax_type, i.taxable_amount, i.cgst_amount, i.sgst_amount, i.igst_amount,
                   i.total_amount, i.buyer_gstin, i.buyer_business_name
            FROM invoices i
            INNER JOIN orders o ON o.order_id = i.order_id
            WHERE o.user_id = :uid
            ORDER BY i.invoice_date DESC
        ');
        $iStmt->execute(['uid' => $userId]);
        $invoices = array_map(fn($i) => [
            'invoice_id' => (int)$i['invoice_id'],
            'order_id' => (int)$i['order_id'],
            'invoice_number' => $i['invoice_number'],
            'financial_year' => $i['financial_year'],
            'invoice_date' => $i['invoice_date'],
            'tax_type' => $i['tax_type'],
            'taxable_amount' => (float)$i['taxable_amount'],
            'cgst_amount' => (float)$i['cgst_amount'],
            'sgst_amount' => (float)$i['sgst_amount'],
            'igst_amount' => (float)$i['igst_amount'],
            'total_amount' => (float)$i['total_amount'],
            'buyer_gstin' => $i['buyer_gstin'] ?? '',
            'buyer_business_name' => $i['buyer_business_name'] ?? '',
        ], $iStmt->fetchAll());

        $states = [];
        foreach (CommerceModel::GST_STATES as $code => $name) {
            $states[] = ['code' => $code, 'name' => $name];
        }

        jsonResponse(true, 'GST records loaded.', [
            'profiles' => $profiles,
            'invoices' => $invoices,
            'states' => $states,
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'save') {
        $gstin = strtoupper(trim((string)($data['gstin'] ?? '')));
        $businessName = sanitizeText((string)($data['business_name'] ?? ''));
        $address = sanitizeText((string)($data['registered_address'] ?? ''));
        $stateCode = trim((string)($data['state_code'] ?? ''));
        $isDefault = filter_var($data['is_default'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if (!CommerceModel::isValidGstin($gstin)) {
            jsonResponse(false, 'Enter a valid 15-character GSTIN (e.g. 24ABCDE1234F1Z5).', [], 400);
        }
        if ($businessName === '' || $address === '') {
            jsonResponse(false, 'Business name and registered address are required.', [], 400);
        }
        if ($stateCode === '') {
            $stateCode = substr($gstin, 0, 2);
        }
        $stateName = CommerceModel::getStateName($stateCode);

        $db->beginTransaction();
        if ($isDefault) {
            $db->prepare('UPDATE gst_details SET is_default = FALSE WHERE user_id = :uid')->execute(['uid' => $userId]);
        }
        $stmt = $db->prepare('
            INSERT INTO gst_details (user_id, gstin, business_name, registered_address, state_name, state_code, is_default)
            VALUES (:uid, :gstin, :biz, :addr, :sname, :scode, :def)
            ON CONFLICT (user_id, gstin) DO UPDATE SET
                business_name = EXCLUDED.business_name,
                registered_address = EXCLUDED.registered_address,
                state_name = EXCLUDED.state_name,
                state_code = EXCLUDED.state_code,
                is_default = EXCLUDED.is_default
            RETURNING gst_detail_id
        ');
        $stmt->bindValue('uid', $userId, PDO::PARAM_INT);
        $stmt->bindValue('gstin', $gstin);
        $stmt->bindValue('biz', $businessName);
        $stmt->bindValue('addr', $address);
        $stmt->bindValue('sname', $stateName);
        $stmt->bindValue('scode', $stateCode);
        $stmt->bindValue('def', $isDefault, PDO::PARAM_BOOL);
        $stmt->execute();
        $id = (int)$stmt->fetchColumn();
        $db->commit();

        jsonResponse(true, 'GST profile saved.', ['gst_detail_id' => $id]);
    }

    if ($action === 'delete') {
        $id = (int)($data['gst_detail_id'] ?? 0);
        if ($id <= 0) {
            jsonResponse(false, 'Invalid GST profile ID.', [], 400);
        }
        $db->prepare('DELETE FROM gst_details WHERE gst_detail_id = :id AND user_id = :uid')
            ->execute(['id' => $id, 'uid' => $userId]);
        jsonResponse(true, 'GST profile deleted.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log('GST API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to manage GST details.', [], 500);
}
