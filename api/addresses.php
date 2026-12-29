<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/models/CommerceModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->prepare('SELECT * FROM addresses WHERE user_id = :uid ORDER BY is_default DESC, created_at DESC');
        $stmt->execute(['uid' => $userId]);
        $addresses = array_map(fn($a) => [
            'address_id' => (int)$a['address_id'],
            'label' => $a['label'],
            'recipient_name' => $a['recipient_name'],
            'phone' => $a['phone'],
            'address_line' => $a['address_line'],
            'city' => $a['city'],
            'state_name' => $a['state_name'],
            'state_code' => $a['state_code'] ?? '',
            'pincode' => $a['pincode'],
            'is_default' => (bool)$a['is_default'],
        ], $stmt->fetchAll());
        $states = [];
        foreach (CommerceModel::GST_STATES as $code => $name) {
            $states[] = ['code' => $code, 'name' => $name];
        }
        jsonResponse(true, 'Addresses loaded.', ['addresses' => $addresses, 'states' => $states]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'save') {
        $id = (int)($data['address_id'] ?? 0);
        $label = sanitizeText((string)($data['label'] ?? 'Home')) ?: 'Home';
        $name = sanitizeText((string)($data['recipient_name'] ?? ''));
        $phone = sanitizeText((string)($data['phone'] ?? ''));
        $line = sanitizeText((string)($data['address_line'] ?? ''));
        $city = sanitizeText((string)($data['city'] ?? ''));
        $stateCode = trim((string)($data['state_code'] ?? ''));
        $stateName = sanitizeText((string)($data['state_name'] ?? CommerceModel::getStateName($stateCode)));
        $pincode = preg_replace('/\D+/', '', (string)($data['pincode'] ?? ''));
        $isDefault = filter_var($data['is_default'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($name === '' || $phone === '' || $line === '' || $city === '' || strlen($pincode) !== 6) {
            jsonResponse(false, 'Name, phone, street address, city, and 6-digit PIN code are required.', [], 400);
        }

        $db->beginTransaction();
        if ($isDefault) {
            $db->prepare('UPDATE addresses SET is_default = FALSE WHERE user_id = :uid')->execute(['uid' => $userId]);
        }
        if ($id > 0) {
            $stmt = $db->prepare('
                UPDATE addresses
                SET label=:lbl, recipient_name=:name, phone=:phone, address_line=:line,
                    city=:city, state_name=:sname, state_code=:scode, pincode=:pin, is_default=:def
                WHERE address_id=:id AND user_id=:uid
            ');
            $stmt->bindValue('id', $id, PDO::PARAM_INT);
        } else {
            $stmt = $db->prepare('
                INSERT INTO addresses (user_id, label, recipient_name, phone, address_line, city, state_name, state_code, pincode, is_default)
                VALUES (:uid, :lbl, :name, :phone, :line, :city, :sname, :scode, :pin, :def)
                RETURNING address_id
            ');
        }
        $stmt->bindValue('uid', $userId, PDO::PARAM_INT);
        $stmt->bindValue('lbl', $label);
        $stmt->bindValue('name', $name);
        $stmt->bindValue('phone', $phone);
        $stmt->bindValue('line', $line);
        $stmt->bindValue('city', $city);
        $stmt->bindValue('sname', $stateName);
        $stmt->bindValue('scode', $stateCode);
        $stmt->bindValue('pin', $pincode);
        $stmt->bindValue('def', $isDefault, PDO::PARAM_BOOL);
        $stmt->execute();
        $outId = $id > 0 ? $id : (int)$stmt->fetchColumn();
        $db->commit();
        jsonResponse(true, 'Address saved.', ['address_id' => $outId]);
    }

    if ($action === 'delete') {
        $id = (int)($data['address_id'] ?? 0);
        if ($id <= 0) jsonResponse(false, 'Invalid address ID.', [], 400);
        $db->prepare('DELETE FROM addresses WHERE address_id = :id AND user_id = :uid')
            ->execute(['id' => $id, 'uid' => $userId]);
        jsonResponse(true, 'Address removed.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    if ($db->inTransaction()) $db->rollBack();
    error_log('Addresses API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to manage addresses.', [], 500);
}
