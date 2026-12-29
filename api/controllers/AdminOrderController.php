<?php
declare(strict_types=1);

class AdminOrderController
{
    private OrderService $orders;
    private ReviewService $reviews;
    private DeviceWarrantyService $support;

    public function __construct()
    {
        $this->orders = new OrderService();
        $this->reviews = new ReviewService();
        $this->support = new DeviceWarrantyService();
    }

    // Orders
    public function getOrders(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'Order loaded.', ['order' => $this->orders->getAdminOrderDetail((int)$request->query['id'])]);
        }
        $list = $this->orders->getAdminOrders([
            'search' => trim((string)($request->query['search'] ?? '')),
            'status' => trim((string)($request->query['status'] ?? '')),
        ]);
        return Response::json(true, 'Orders loaded.', ['orders' => $list]);
    }

    public function postOrders(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', 'update_status'));
        $orderId = (int)$request->input('order_id', 0);

        if ($action === 'save_shipment') {
            $this->orders->saveShipment($actorId, $orderId, $request->body);
            return Response::json(true, 'Shipment tracking saved.');
        }

        $note = isset($request->body['note']) ? (string)$request->body['note'] : null;
        $status = $this->orders->updateOrderStatus($actorId, $orderId, trim((string)$request->input('status', '')), $note);
        return Response::json(true, "Order status updated to '{$status}'.", ['status' => $status]);
    }

    // Returns
    public function getReturns(Request $request): Response
    {
        if (isset($request->query['id'])) {
            return Response::json(true, 'Return details loaded.', ['return' => $this->orders->getAdminReturnDetail((int)$request->query['id'])]);
        }
        $returns = $this->orders->getAdminReturns([
            'status' => trim((string)($request->query['status'] ?? '')),
            'search' => trim((string)($request->query['search'] ?? '')),
        ]);
        return Response::json(true, 'Returns loaded.', ['returns' => $returns]);
    }

    public function postReturns(Request $request): Response
    {
        $res = $this->orders->updateReturnStatus(
            (int)$request->input('return_id', 0),
            trim((string)$request->input('status', '')),
            (string)$request->input('admin_notes', '')
        );
        return Response::json(true, "Return status updated to '{$res['status']}'.", $res);
    }

    // Reviews
    public function getReviews(Request $request): Response
    {
        $reviews = $this->reviews->listAdmin([
            'status' => trim((string)($request->query['status'] ?? '')),
            'search' => trim((string)($request->query['search'] ?? '')),
        ]);
        return Response::json(true, 'Reviews loaded.', ['reviews' => $reviews]);
    }

    public function postReviews(Request $request): Response
    {
        $msg = $this->reviews->moderate((int)$request->input('review_id', 0), trim((string)$request->input('action', '')));
        return Response::json(true, $msg);
    }

    // Support & Warranty
    public function getSupport(Request $request): Response
    {
        return Response::json(true, 'Support & warranty data loaded.', $this->support->getAdminOverview());
    }

    public function postSupport(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'reply_ticket') {
            $this->support->replyAsStaff($actorId, (int)$request->input('ticket_id', 0), (string)$request->input('body', ''), trim((string)$request->input('status', 'In Progress')));
            return Response::json(true, 'Reply posted.');
        }
        if ($action === 'update_ticket_status') {
            $status = trim((string)$request->input('status', ''));
            $this->support->updateTicketStatus($actorId, (int)$request->input('ticket_id', 0), $status);
            return Response::json(true, "Ticket marked as {$status}.");
        }
        if ($action === 'register_device') {
            $id = $this->support->registerDevice($actorId, $request->body);
            return Response::json(true, 'Device & warranty record saved.', ['device_id' => $id], 201);
        }
        if ($action === 'delete_device') {
            $this->support->deleteDevice($actorId, (int)$request->input('device_id', 0));
            return Response::json(true, 'Device record deleted.');
        }
        throw new BadRequestException('Invalid action.');
    }
}
