<?php
declare(strict_types=1);

class InventoryService
{
    private InventoryDao $inventory;
    private ActivityLogDao $logs;

    public function __construct()
    {
        $this->inventory = new InventoryDao();
        $this->logs = new ActivityLogDao();
    }

    public function getOverviewWithMovements(array $filters, ?int $variantId = null): array
    {
        $this->inventory->releaseExpiredReservations();
        $rows = $this->inventory->getOverviewRows($filters['search'] ?? null);

        $all = [];
        $lowStockCount = 0;
        $outOfStockCount = 0;
        $reservedUnits = 0;

        foreach ($rows as $r) {
            $stock = (int)$r['stock_quantity'];
            $reserved = (int)$r['reserved_quantity'];
            $available = (int)$r['available_quantity'];
            $threshold = (int)$r['low_stock_threshold'];
            $isOut = $available === 0;
            $isLow = !$isOut && $available <= $threshold;

            if ($isOut) {
                $outOfStockCount++;
            } elseif ($isLow) {
                $lowStockCount++;
            }
            $reservedUnits += $reserved;

            $discount = computeDiscountMeta((float)$r['price'], $r['mrp'] !== null ? (float)$r['mrp'] : null);
            $all[] = [
                'variant_id' => (int)$r['variant_id'],
                'product_id' => (int)$r['product_id'],
                'sku' => $r['sku'] ?? '',
                'product_name' => $r['product_name'],
                'product_status' => $r['product_status'],
                'brand_name' => $r['brand_name'] ?? '',
                'category_name' => $r['category_name'] ?? '',
                'color' => $r['color'] ?? '',
                'ram_gb' => $r['ram_gb'] !== null ? (int)$r['ram_gb'] : 0,
                'storage_gb' => $r['storage_gb'] !== null ? (int)$r['storage_gb'] : 0,
                'price' => (float)$r['price'],
                'mrp' => $discount['mrp'],
                'discount_percent' => $discount['discount_percent'],
                'savings' => $discount['savings'],
                'stock_quantity' => $stock,
                'reserved_quantity' => $reserved,
                'available_quantity' => $available,
                'low_stock_threshold' => $threshold,
                'is_low_stock' => $isLow,
                'is_out_of_stock' => $isOut,
            ];
        }

        $filter = strtolower(trim((string)($filters['filter'] ?? 'all')));
        $filtered = array_values(array_filter($all, function ($row) use ($filter) {
            if ($filter === 'low_stock') return $row['is_low_stock'];
            if ($filter === 'out_of_stock') return $row['is_out_of_stock'];
            if ($filter === 'reserved') return $row['reserved_quantity'] > 0;
            return true;
        }));

        return [
            'variants' => $filtered,
            'summary' => [
                'total_skus' => count($all),
                'low_stock_count' => $lowStockCount,
                'out_of_stock_count' => $outOfStockCount,
                'reserved_units' => $reservedUnits,
            ],
            'movements' => $this->inventory->getMovements(80, $variantId),
        ];
    }

    public function adjustStock(int $actorId, array $data): array
    {
        $variantId = (int)($data['variant_id'] ?? 0);
        $mode = ($data['mode'] ?? 'set') === 'delta' ? 'delta' : 'set';
        $value = (int)($data['value'] ?? 0);
        $movementType = trim((string)($data['movement_type'] ?? 'adjustment'));
        $note = sanitizeText((string)($data['note'] ?? ''));
        $threshold = isset($data['low_stock_threshold']) && $data['low_stock_threshold'] !== ''
            ? (int)$data['low_stock_threshold']
            : null;

        if ($variantId <= 0) {
            throw new BadRequestException('Valid variant ID is required.');
        }
        if (!in_array($movementType, ['restock', 'adjustment', 'return'], true)) {
            throw new BadRequestException('Invalid movement type.');
        }

        $this->inventory->beginTransaction();
        $this->inventory->releaseExpiredReservations();
        $row = $this->inventory->lockVariantForAdjustment($variantId);
        if (!$row) {
            $this->inventory->rollBack();
            throw new NotFoundException('Variant not found.');
        }

        $before = (int)$row['stock_quantity'];
        $reserved = (int)$row['reserved_quantity'];
        $after = $mode === 'delta' ? $before + $value : $value;
        if ($after < 0) {
            $this->inventory->rollBack();
            throw new BadRequestException('Stock quantity cannot be negative.');
        }
        if ($after < $reserved) {
            $this->inventory->rollBack();
            throw new BadRequestException("Cannot lower stock to {$after} because {$reserved} unit(s) are currently reserved in active checkouts.");
        }

        $delta = $after - $before;
        $nextThreshold = $threshold !== null ? max(0, $threshold) : (int)$row['low_stock_threshold'];
        $this->inventory->updateVariantStockAndThreshold($variantId, $after, $nextThreshold);

        if ($delta !== 0) {
            $this->inventory->recordMovement($variantId, $movementType, $delta, $before, $after, 'admin_adjustment', $variantId, $note ?: null, $actorId);
        }

        $this->logs->log($actorId, 'inventory.adjusted', 'variant', $variantId, [
            'sku' => $row['sku'] ?? null,
            'type' => $movementType,
            'before' => $before,
            'after' => $after,
            'threshold' => $nextThreshold,
        ]);
        $this->inventory->commit();

        return [
            'variant_id' => $variantId,
            'stock_before' => $before,
            'stock_after' => $after,
            'quantity_delta' => $delta,
            'reserved_quantity' => $reserved,
            'available_quantity' => max(0, $after - $reserved),
            'low_stock_threshold' => $nextThreshold,
        ];
    }

    public function releaseExpired(int $actorId): int
    {
        $this->inventory->beginTransaction();
        $released = $this->inventory->releaseExpiredReservations();
        $this->inventory->commit();
        $this->logs->log($actorId, 'inventory.reservations_swept', 'inventory_reservations', null, ['released_units' => $released]);
        return $released;
    }
}
