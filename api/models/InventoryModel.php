<?php
require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/core/bootstrap.php';

class InventoryModel
{
    private PDO $db;

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? getDatabaseConnection();
    }

    public function releaseExpiredReservations(): int
    {
        $ownTx = !$this->db->inTransaction();
        if ($ownTx) {
            $this->db->beginTransaction();
        }
        try {
            $stmt = $this->db->query("
                WITH expired AS (
                    UPDATE inventory_reservations
                    SET status = 'expired', updated_at = CURRENT_TIMESTAMP
                    WHERE status = 'active' AND expires_at <= CURRENT_TIMESTAMP
                    RETURNING variant_id, quantity
                ),
                totals AS (
                    SELECT variant_id, SUM(quantity) AS qty
                    FROM expired
                    GROUP BY variant_id
                )
                UPDATE product_variants pv
                SET reserved_quantity = GREATEST(0, pv.reserved_quantity - t.qty)
                FROM totals t
                WHERE pv.variant_id = t.variant_id
                RETURNING t.qty
            ");
            $count = 0;
            foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $q) {
                $count += (int)$q;
            }
            if ($ownTx) {
                $this->db->commit();
            }
            return $count;
        } catch (Throwable $e) {
            if ($ownTx && $this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function releaseUserReservations(int $userId, string $targetStatus = 'released'): int
    {
        if (!in_array($targetStatus, ['released', 'converted', 'expired'], true)) {
            $targetStatus = 'released';
        }
        $ownTx = !$this->db->inTransaction();
        if ($ownTx) {
            $this->db->beginTransaction();
        }
        try {
            $stmt = $this->db->prepare("
                WITH closed AS (
                    UPDATE inventory_reservations
                    SET status = :status, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = :uid AND status = 'active'
                    RETURNING variant_id, quantity
                ),
                totals AS (
                    SELECT variant_id, SUM(quantity) AS qty
                    FROM closed
                    GROUP BY variant_id
                )
                UPDATE product_variants pv
                SET reserved_quantity = GREATEST(0, pv.reserved_quantity - t.qty)
                FROM totals t
                WHERE pv.variant_id = t.variant_id
                RETURNING t.qty
            ");
            $stmt->execute(['status' => $targetStatus, 'uid' => $userId]);
            $count = 0;
            foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $q) {
                $count += (int)$q;
            }
            if ($ownTx) {
                $this->db->commit();
            }
            return $count;
        } catch (Throwable $e) {
            if ($ownTx && $this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function reserveUserCart(int $userId, int $ttlMinutes = 15): array
    {
        $ttlMinutes = max(5, min(60, $ttlMinutes));
        $this->db->beginTransaction();
        try {
            $this->releaseExpiredReservations();
            $this->releaseUserReservations($userId, 'released');

            $cartStmt = $this->db->prepare('
                SELECT c.variant_id, c.quantity, pv.stock_quantity, pv.reserved_quantity,
                       p.product_name, p.status AS product_status
                FROM cart c
                INNER JOIN product_variants pv ON c.variant_id = pv.variant_id
                INNER JOIN products p ON pv.product_id = p.product_id
                WHERE c.user_id = :uid
                FOR UPDATE OF pv
            ');
            $cartStmt->execute(['uid' => $userId]);
            $items = $cartStmt->fetchAll();

            if (count($items) === 0) {
                $this->db->commit();
                return ['ok' => false, 'message' => 'Your cart is empty.', 'expires_at' => null, 'reserved_units' => 0];
            }

            foreach ($items as $item) {
                if (strtolower((string)$item['product_status']) === 'inactive') {
                    $this->db->rollBack();
                    return [
                        'ok' => false,
                        'message' => "\"{$item['product_name']}\" is currently unavailable.",
                        'expires_at' => null,
                        'reserved_units' => 0,
                    ];
                }
                $available = max(0, (int)$item['stock_quantity'] - (int)$item['reserved_quantity']);
                $qty = (int)$item['quantity'];
                if ($qty > $available) {
                    $this->db->rollBack();
                    return [
                        'ok' => false,
                        'message' => "Only {$available} unit(s) of \"{$item['product_name']}\" are currently available.",
                        'expires_at' => null,
                        'reserved_units' => 0,
                    ];
                }
            }

            $expiresAt = gmdate('Y-m-d\TH:i:s\Z', time() + $ttlMinutes * 60);
            $insStmt = $this->db->prepare("
                INSERT INTO inventory_reservations (user_id, variant_id, quantity, status, expires_at)
                VALUES (:uid, :vid, :qty, 'active', :exp)
            ");
            $updStmt = $this->db->prepare('
                UPDATE product_variants
                SET reserved_quantity = reserved_quantity + :qty
                WHERE variant_id = :vid
            ');

            $totalUnits = 0;
            foreach ($items as $item) {
                $qty = (int)$item['quantity'];
                $vid = (int)$item['variant_id'];
                $insStmt->execute(['uid' => $userId, 'vid' => $vid, 'qty' => $qty, 'exp' => $expiresAt]);
                $updStmt->execute(['qty' => $qty, 'vid' => $vid]);
                $totalUnits += $qty;
            }

            $this->db->commit();
            return [
                'ok' => true,
                'message' => "Stock reserved for {$ttlMinutes} minutes.",
                'expires_at' => $expiresAt,
                'reserved_units' => $totalUnits,
                'ttl_minutes' => $ttlMinutes,
            ];
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function getUserActiveReservationExpiry(int $userId): ?string
    {
        $this->releaseExpiredReservations();
        $stmt = $this->db->prepare("
            SELECT MAX(expires_at) FROM inventory_reservations
            WHERE user_id = :uid AND status = 'active' AND expires_at > CURRENT_TIMESTAMP
        ");
        $stmt->execute(['uid' => $userId]);
        $val = $stmt->fetchColumn();
        return $val ? (string)$val : null;
    }

    public function recordMovement(
        int $variantId,
        string $movementType,
        int $quantityDelta,
        int $stockBefore,
        int $stockAfter,
        ?string $referenceType = null,
        string|int|null $referenceId = null,
        ?string $note = null,
        ?int $createdBy = null
    ): void {
        $stmt = $this->db->prepare('
            INSERT INTO stock_movements (
                variant_id, movement_type, quantity_delta, stock_before, stock_after,
                reference_type, reference_id, note, created_by
            ) VALUES (
                :vid, :mtype, :delta, :before, :after, :rtype, :rid, :note, :uid
            )
        ');
        $stmt->execute([
            'vid' => $variantId,
            'mtype' => $movementType,
            'delta' => $quantityDelta,
            'before' => $stockBefore,
            'after' => $stockAfter,
            'rtype' => $referenceType,
            'rid' => $referenceId !== null ? (string)$referenceId : null,
            'note' => $note,
            'uid' => $createdBy,
        ]);
    }

    public function adjustStock(
        int $variantId,
        string $mode,
        int $value,
        string $movementType,
        ?string $note,
        ?int $lowStockThreshold,
        int $actorId
    ): array {
        if (!in_array($movementType, ['restock', 'adjustment', 'return'], true)) {
            throw new InvalidArgumentException('Invalid movement type.');
        }
        $ownTx = !$this->db->inTransaction();
        if ($ownTx) {
            $this->db->beginTransaction();
        }
        try {
            $this->releaseExpiredReservations();
            $stmt = $this->db->prepare('
                SELECT variant_id, product_id, sku, stock_quantity, reserved_quantity, low_stock_threshold
                FROM product_variants
                WHERE variant_id = :vid
                FOR UPDATE
            ');
            $stmt->execute(['vid' => $variantId]);
            $row = $stmt->fetch();
            if (!$row) {
                throw new RuntimeException('Variant not found.');
            }

            $before = (int)$row['stock_quantity'];
            $reserved = (int)$row['reserved_quantity'];
            $after = $mode === 'delta' ? $before + $value : $value;
            if ($after < 0) {
                throw new InvalidArgumentException('Stock quantity cannot be negative.');
            }
            if ($after < $reserved) {
                throw new InvalidArgumentException(
                    "Cannot lower stock to {$after} because {$reserved} unit(s) are currently reserved in active checkouts."
                );
            }

            $delta = $after - $before;
            $nextThreshold = $lowStockThreshold !== null ? max(0, $lowStockThreshold) : (int)$row['low_stock_threshold'];

            $this->db->prepare('
                UPDATE product_variants
                SET stock_quantity = :stock, low_stock_threshold = :thresh
                WHERE variant_id = :vid
            ')->execute([
                'stock' => $after,
                'thresh' => $nextThreshold,
                'vid' => $variantId,
            ]);

            if ($delta !== 0) {
                $this->recordMovement(
                    $variantId,
                    $movementType,
                    $delta,
                    $before,
                    $after,
                    'admin_adjustment',
                    $variantId,
                    $note ?: null,
                    $actorId
                );
            }

            logActivity($actorId, 'inventory.adjusted', 'variant', $variantId, [
                'sku' => $row['sku'] ?? null,
                'type' => $movementType,
                'before' => $before,
                'after' => $after,
                'threshold' => $nextThreshold,
            ]);

            if ($ownTx) {
                $this->db->commit();
            }

            return [
                'variant_id' => $variantId,
                'stock_before' => $before,
                'stock_after' => $after,
                'quantity_delta' => $delta,
                'reserved_quantity' => $reserved,
                'available_quantity' => max(0, $after - $reserved),
                'low_stock_threshold' => $nextThreshold,
            ];
        } catch (Throwable $e) {
            if ($ownTx && $this->db->inTransaction()) {
                $this->db->rollBack();
            }
            throw $e;
        }
    }

    public function getInventoryOverview(array $filters = []): array
    {
        $this->releaseExpiredReservations();

        $sql = '
            SELECT pv.variant_id, pv.product_id, pv.sku, pv.color, pv.ram_gb, pv.storage_gb,
                   pv.mrp, pv.price, pv.stock_quantity, pv.reserved_quantity, pv.low_stock_threshold,
                   GREATEST(0, pv.stock_quantity - pv.reserved_quantity) AS available_quantity,
                   p.product_name, p.status AS product_status,
                   b.brand_name, c.category_name
            FROM product_variants pv
            INNER JOIN products p ON p.product_id = pv.product_id
            LEFT JOIN brands b ON b.brand_id = p.brand_id
            LEFT JOIN categories c ON c.category_id = p.category_id
            WHERE 1=1
        ';
        $params = [];

        if (!empty($filters['search'])) {
            $sql .= ' AND (p.product_name ILIKE :q OR pv.sku ILIKE :q2 OR b.brand_name ILIKE :q3 OR pv.color ILIKE :q4)';
            $term = '%' . $filters['search'] . '%';
            $params['q'] = $term;
            $params['q2'] = $term;
            $params['q3'] = $term;
            $params['q4'] = $term;
        }

        $sql .= ' ORDER BY GREATEST(0, pv.stock_quantity - pv.reserved_quantity) ASC, p.product_name ASC, pv.variant_id ASC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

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
            if ($filter === 'low_stock') {
                return $row['is_low_stock'];
            }
            if ($filter === 'out_of_stock') {
                return $row['is_out_of_stock'];
            }
            if ($filter === 'reserved') {
                return $row['reserved_quantity'] > 0;
            }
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
        ];
    }

    public function getMovements(int $limit = 60, ?int $variantId = null): array
    {
        $sql = '
            SELECT sm.*, pv.sku, pv.color, pv.ram_gb, pv.storage_gb,
                   p.product_name, u.full_name AS actor_name
            FROM stock_movements sm
            INNER JOIN product_variants pv ON pv.variant_id = sm.variant_id
            INNER JOIN products p ON p.product_id = pv.product_id
            LEFT JOIN users u ON u.id = sm.created_by
            WHERE 1=1
        ';
        $params = [];
        if ($variantId !== null && $variantId > 0) {
            $sql .= ' AND sm.variant_id = :vid';
            $params['vid'] = $variantId;
        }
        $sql .= ' ORDER BY sm.created_at DESC, sm.movement_id DESC LIMIT :limit';

        $stmt = $this->db->prepare($sql);
        foreach ($params as $k => $v) {
            $stmt->bindValue($k, $v, PDO::PARAM_INT);
        }
        $stmt->bindValue('limit', max(1, min(200, $limit)), PDO::PARAM_INT);
        $stmt->execute();

        return array_map(fn($m) => [
            'movement_id' => (int)$m['movement_id'],
            'variant_id' => (int)$m['variant_id'],
            'sku' => $m['sku'] ?? '',
            'product_name' => $m['product_name'],
            'color' => $m['color'] ?? '',
            'ram_gb' => $m['ram_gb'] !== null ? (int)$m['ram_gb'] : 0,
            'storage_gb' => $m['storage_gb'] !== null ? (int)$m['storage_gb'] : 0,
            'movement_type' => $m['movement_type'],
            'quantity_delta' => (int)$m['quantity_delta'],
            'stock_before' => (int)$m['stock_before'],
            'stock_after' => (int)$m['stock_after'],
            'reference_type' => $m['reference_type'] ?? '',
            'reference_id' => $m['reference_id'] ?? '',
            'note' => $m['note'] ?? '',
            'actor_name' => $m['actor_name'] ?? 'System',
            'created_at' => $m['created_at'],
        ], $stmt->fetchAll());
    }
}
