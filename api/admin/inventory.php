<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/models/InventoryModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('inventory.manage');

$model = new InventoryModel();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $overview = $model->getInventoryOverview([
            'search' => trim((string)($_GET['search'] ?? '')),
            'filter' => trim((string)($_GET['filter'] ?? 'all')),
        ]);
        $variantId = isset($_GET['variant_id']) ? (int)$_GET['variant_id'] : null;
        $movements = $model->getMovements(80, $variantId);
        jsonResponse(true, 'Inventory loaded.', array_merge($overview, ['movements' => $movements]));
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'adjust') {
        $variantId = (int)($data['variant_id'] ?? 0);
        $mode = ($data['mode'] ?? 'set') === 'delta' ? 'delta' : 'set';
        $value = (int)($data['value'] ?? 0);
        $movementType = trim((string)($data['movement_type'] ?? 'adjustment'));
        $note = sanitizeText((string)($data['note'] ?? ''));
        $threshold = isset($data['low_stock_threshold']) && $data['low_stock_threshold'] !== ''
            ? (int)$data['low_stock_threshold']
            : null;

        if ($variantId <= 0) {
            jsonResponse(false, 'Valid variant ID is required.', [], 400);
        }

        $result = $model->adjustStock($variantId, $mode, $value, $movementType, $note, $threshold, $actorId);
        jsonResponse(true, 'Inventory updated successfully.', ['variant' => $result]);
    }

    if ($action === 'release_expired') {
        $released = $model->releaseExpiredReservations();
        logActivity($actorId, 'inventory.reservations_swept', 'inventory_reservations', null, ['released_units' => $released]);
        jsonResponse(true, $released > 0 ? "Released {$released} expired reserved unit(s)." : 'No expired reservations found.', [
            'released_units' => $released,
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (InvalidArgumentException $e) {
    jsonResponse(false, $e->getMessage(), [], 400);
} catch (RuntimeException $e) {
    jsonResponse(false, $e->getMessage(), [], 404);
} catch (PDOException $e) {
    error_log('Admin inventory error: ' . $e->getMessage());
    jsonResponse(false, 'Database error while managing inventory.', [], 500);
}
