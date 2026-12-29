<?php
require_once dirname(__DIR__) . '/middleware/AuthMiddleware.php';
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/models/CommerceModel.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$actorId = AuthMiddleware::requirePermission('gst.manage');
$db = getDatabaseConnection();
$commerce = new CommerceModel($db);

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $rows = $db->query('
            SELECT i.*, o.status AS order_status
            FROM invoices i
            INNER JOIN orders o ON o.order_id = i.order_id
            ORDER BY i.invoice_date DESC, i.invoice_id DESC
        ')->fetchAll();

        $summary = [
            'invoice_count' => count($rows),
            'total_taxable' => 0.0,
            'total_cgst' => 0.0,
            'total_sgst' => 0.0,
            'total_igst' => 0.0,
            'total_billed' => 0.0,
        ];
        $invoices = [];
        foreach ($rows as $r) {
            $summary['total_taxable'] += (float)$r['taxable_amount'];
            $summary['total_cgst'] += (float)$r['cgst_amount'];
            $summary['total_sgst'] += (float)$r['sgst_amount'];
            $summary['total_igst'] += (float)$r['igst_amount'];
            $summary['total_billed'] += (float)$r['total_amount'];
            $invoices[] = [
                'invoice_id' => (int)$r['invoice_id'],
                'order_id' => (int)$r['order_id'],
                'order_status' => $r['order_status'],
                'invoice_number' => $r['invoice_number'],
                'financial_year' => $r['financial_year'],
                'invoice_date' => $r['invoice_date'],
                'buyer_name' => $r['buyer_name'],
                'buyer_gstin' => $r['buyer_gstin'] ?? '',
                'buyer_business_name' => $r['buyer_business_name'] ?? '',
                'place_of_supply' => $r['place_of_supply'] ?? '',
                'tax_type' => $r['tax_type'],
                'taxable_amount' => (float)$r['taxable_amount'],
                'cgst_amount' => (float)$r['cgst_amount'],
                'sgst_amount' => (float)$r['sgst_amount'],
                'igst_amount' => (float)$r['igst_amount'],
                'total_amount' => (float)$r['total_amount'],
            ];
        }

        $uninvoiced = array_map('intval', $db->query('
            SELECT o.order_id FROM orders o
            LEFT JOIN invoices i ON i.order_id = o.order_id
            WHERE i.invoice_id IS NULL
            ORDER BY o.order_id DESC
        ')->fetchAll(PDO::FETCH_COLUMN));

        jsonResponse(true, 'GST invoices loaded.', [
            'invoices' => $invoices,
            'summary' => $summary,
            'uninvoiced_order_ids' => $uninvoiced,
            'gst_config' => $commerce->getGstConfig(),
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'generate_missing') {
        $orderId = (int)($data['order_id'] ?? 0);
        if ($orderId > 0) {
            $inv = $commerce->generateInvoiceForOrder($orderId);
            logActivity($actorId, 'invoice.generated', 'invoice', $inv['invoice_id'] ?? $orderId, ['order_id' => $orderId]);
            jsonResponse(true, "Invoice {$inv['invoice_number']} ready.", ['invoice' => $inv]);
        }
        $ids = array_map('intval', $db->query('
            SELECT o.order_id FROM orders o
            LEFT JOIN invoices i ON i.order_id = o.order_id
            WHERE i.invoice_id IS NULL
            ORDER BY o.order_id ASC
        ')->fetchAll(PDO::FETCH_COLUMN));
        foreach ($ids as $oid) {
            $commerce->generateInvoiceForOrder($oid);
        }
        logActivity($actorId, 'invoice.batch_generated', 'invoice', null, ['count' => count($ids)]);
        jsonResponse(true, count($ids) > 0 ? 'Generated ' . count($ids) . ' invoice(s).' : 'All orders already have invoices.', [
            'generated_count' => count($ids),
        ]);
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (Throwable $e) {
    error_log('Admin GST error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to process GST invoice request.', [], 500);
}
