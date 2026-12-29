<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/models/InventoryModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$model = new InventoryModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $expiresAt = $model->getUserActiveReservationExpiry($userId);
        jsonResponse(true, 'Reservation status loaded.', [
            'active' => $expiresAt !== null,
            'expires_at' => $expiresAt,
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'reserve') {
        $result = $model->reserveUserCart($userId, 15);
        if (!$result['ok']) {
            jsonResponse(false, $result['message'], [
                'active' => false,
                'expires_at' => null,
            ], 400);
        }
        jsonResponse(true, $result['message'], [
            'active' => true,
            'expires_at' => $result['expires_at'],
            'reserved_units' => $result['reserved_units'],
            'ttl_minutes' => $result['ttl_minutes'],
        ]);
    }

    if ($action === 'release') {
        $released = $model->releaseUserReservations($userId, 'released');
        jsonResponse(true, 'Reservation released.', [
            'active' => false,
            'released_units' => $released,
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Reservations API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to update stock reservation.', [], 500);
}
