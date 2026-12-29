<?php
declare(strict_types=1);

class OrderService
{
    private const VALID_ORDER_STATUSES = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];
    private const VALID_RETURN_REASONS = [
        'Defective / Damaged Item',
        'Wrong Item Received',
        'Item Not as Described',
        'Performance or Technical Issue',
        'Changed Mind / No Longer Needed',
        'Other',
    ];
    private const VALID_RETURN_STATUSES = ['Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];

    private OrderDao $orders;
    private ReturnDao $returns;
    private NotificationDao $notifications;
    private ActivityLogDao $logs;

    public function __construct()
    {
        $this->orders = new OrderDao();
        $this->returns = new ReturnDao();
        $this->notifications = new NotificationDao();
        $this->logs = new ActivityLogDao();
    }

    public function getCustomerOrderDetail(int $orderId, int $userId, bool $isStaff): array
    {
        if ($orderId <= 0) {
            throw new BadRequestException('Invalid order ID.');
        }
        $order = $this->orders->findDetail($orderId);
        if (!$order || ($order['user_id'] !== $userId && !$isStaff)) {
            throw new NotFoundException('Order not found or unauthorized.');
        }
        return $order;
    }

    public function getCustomerOrders(int $userId): array
    {
        return $this->orders->getAll(['user_id' => $userId]);
    }

    public function getAdminOrderDetail(int $orderId): array
    {
        $order = $this->orders->findDetail($orderId);
        if (!$order) {
            throw new NotFoundException('Order not found.');
        }
        return $order;
    }

    public function getAdminOrders(array $filters): array
    {
        return $this->orders->getAll($filters);
    }

    public function saveShipment(int $actorId, int $orderId, array $data): void
    {
        $carrier = sanitizeText((string)($data['carrier_name'] ?? 'Blue Dart Express')) ?: 'Blue Dart Express';
        $trackingNo = sanitizeText((string)($data['tracking_number'] ?? ''));
        $trackingUrl = sanitizeText((string)($data['tracking_url'] ?? ''));
        $eta = !empty($data['estimated_delivery']) ? trim((string)$data['estimated_delivery']) : null;
        $shipStatus = sanitizeText((string)($data['shipment_status'] ?? 'In Transit')) ?: 'In Transit';

        if ($orderId <= 0) {
            throw new BadRequestException('Valid order ID is required.');
        }
        $ownerUid = $this->orders->findOwnerId($orderId);
        if ($ownerUid === null) {
            throw new NotFoundException('Order not found.');
        }

        $this->orders->upsertShipment($orderId, $carrier, $trackingNo, $trackingUrl, $eta, $shipStatus);
        $this->orders->addStatusHistory(
            $orderId,
            $shipStatus,
            trim("Carrier: {$carrier}" . ($trackingNo ? " · Tracking: {$trackingNo}" : '')),
            $actorId
        );
        $this->notifications->create(
            $ownerUid,
            'order',
            "Shipment updated — Order #{$orderId}",
            $trackingNo ? "Shipped via {$carrier} (Tracking: {$trackingNo})." : "Shipment status: {$shipStatus}.",
            "/track-order?order_id={$orderId}"
        );
        $this->logs->log($actorId, 'shipment.updated', 'order', $orderId, ['carrier' => $carrier, 'tracking' => $trackingNo]);
    }

    public function updateOrderStatus(int $actorId, int $orderId, string $status, ?string $note = null): string
    {
        if ($orderId <= 0 || !in_array($status, self::VALID_ORDER_STATUSES, true)) {
            throw new BadRequestException('Valid order ID and status are required.');
        }

        $this->orders->beginTransaction();
        $order = $this->orders->findForUpdate($orderId);
        if (!$order) {
            $this->orders->rollBack();
            throw new NotFoundException('Order not found.');
        }

        $hasActiveReturn = $this->returns->hasActiveForOrder($orderId);
        if ($hasActiveReturn || in_array(strtolower((string)$order['status']), ['returned', 'return processing', 'cancelled'], true)) {
            $this->orders->rollBack();
            throw new BadRequestException('Order status is locked because a return request exists or the order is returned/cancelled.');
        }

        $this->orders->updateStatus($orderId, $status);
        $this->orders->addStatusHistory($orderId, $status, sanitizeText($note ?? "Status changed to {$status}."), $actorId);

        if ($status === 'Delivered') {
            $this->orders->updatePaymentStatus($orderId, 'Completed');
        } elseif ($status === 'Cancelled' || $status === 'Rejected') {
            $payStatus = ($order['payment_method'] === 'cod') ? 'Cancelled' : 'Refunded';
            $this->orders->updatePaymentStatus($orderId, $payStatus);
        }
        $this->orders->commit();

        $this->notifications->create(
            (int)$order['user_id'],
            'order',
            "Order #{$orderId} is now {$status}",
            "Your order status was updated to {$status}.",
            "/track-order?order_id={$orderId}"
        );
        $this->logs->log($actorId, 'order.status_updated', 'order', $orderId, ['status' => $status]);
        return $status;
    }

    public function getCustomerReturns(int $userId, ?int $orderId = null): array
    {
        $filters = ['user_id' => $userId];
        if ($orderId !== null && $orderId > 0) {
            $filters['order_id'] = $orderId;
        }
        return $this->returns->getAll($filters);
    }

    public function submitReturn(int $userId, array $data): array
    {
        $orderId = (int)($data['order_id'] ?? 0);
        $orderItemId = isset($data['order_item_id']) && $data['order_item_id'] !== '' && $data['order_item_id'] !== null
            ? (int)$data['order_item_id']
            : null;
        $reason = trim((string)($data['reason'] ?? ''));
        $comments = sanitizeText((string)($data['comments'] ?? ''));

        if ($orderId <= 0 || !in_array($reason, self::VALID_RETURN_REASONS, true)) {
            throw new BadRequestException('Valid order ID and return reason are required.');
        }

        $orderStatus = $this->orders->findStatusForUser($orderId, $userId);
        if ($orderStatus === null) {
            throw new NotFoundException('Order not found.');
        }
        if (strtolower($orderStatus) !== 'delivered') {
            throw new BadRequestException('Only delivered orders are eligible for return requests.');
        }
        if ($this->returns->hasActiveForOrder($orderId, $userId)) {
            throw new BadRequestException('A return request for this order is already in progress.');
        }

        $returnId = $this->returns->create($orderId, $userId, $orderItemId, $reason, $comments);
        return ['return_id' => $returnId, 'status' => 'Requested'];
    }

    public function cancelReturn(int $userId, int $returnId): void
    {
        if ($returnId <= 0) {
            throw new BadRequestException('Invalid return ID.');
        }
        $req = $this->returns->findForUser($returnId, $userId);
        if (!$req) {
            throw new NotFoundException('Return request not found.');
        }
        if ($req['status'] !== 'Requested') {
            throw new BadRequestException('Only return requests in "Requested" status can be cancelled.');
        }
        $this->returns->updateStatus($returnId, 'Cancelled');
    }

    public function getAdminReturns(array $filters): array
    {
        return $this->returns->getAll($filters);
    }

    public function getAdminReturnDetail(int $returnId): array
    {
        $ret = $this->returns->findDetail($returnId);
        if (!$ret) {
            throw new NotFoundException('Return request not found.');
        }
        return $ret;
    }

    public function updateReturnStatus(int $returnId, string $status, string $adminNotes): array
    {
        if ($returnId <= 0 || !in_array($status, self::VALID_RETURN_STATUSES, true)) {
            throw new BadRequestException('Valid return ID and status are required.');
        }

        $this->returns->beginTransaction();
        $req = $this->returns->findForUpdate($returnId);
        if (!$req) {
            $this->returns->rollBack();
            throw new NotFoundException('Return request not found.');
        }
        if (in_array($req['status'], ['Completed', 'Rejected', 'Cancelled'], true)) {
            $this->returns->rollBack();
            throw new BadRequestException("Return request is already {$req['status']} and locked.");
        }

        $this->returns->updateStatus($returnId, $status, sanitizeText($adminNotes));
        if ($status === 'Completed') {
            $this->orders->updateStatus((int)$req['order_id'], 'Returned');
            $this->orders->updatePaymentStatus((int)$req['order_id'], 'Refunded');
        } elseif ($status === 'Approved' || $status === 'Processing') {
            $this->orders->updateStatus((int)$req['order_id'], 'Return Processing');
        }
        $this->returns->commit();

        return ['return_id' => $returnId, 'status' => $status];
    }
}
