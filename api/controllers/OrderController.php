<?php
declare(strict_types=1);

class OrderController
{
    private OrderService $service;

    public function __construct()
    {
        $this->service = new OrderService();
    }

    public function orders(Request $request): Response
    {
        $userId = $request->requireUserId();
        if (isset($request->query['id'])) {
            $order = $this->service->getCustomerOrderDetail(
                (int)$request->query['id'],
                $userId,
                $request->hasPermission('orders.manage')
            );
            return Response::json(true, 'Order retrieved.', ['order' => $order]);
        }
        return Response::json(true, 'Orders retrieved.', ['orders' => $this->service->getCustomerOrders($userId)]);
    }

    public function getReturns(Request $request): Response
    {
        $orderId = !empty($request->query['order_id']) ? (int)$request->query['order_id'] : null;
        return Response::json(true, 'Returns loaded.', ['returns' => $this->service->getCustomerReturns($request->requireUserId(), $orderId)]);
    }

    public function postReturns(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'submit_return') {
            return Response::json(true, 'Return request submitted! We will review it shortly.', $this->service->submitReturn($userId, $request->body));
        }
        if ($action === 'cancel_return') {
            $this->service->cancelReturn($userId, (int)$request->input('return_id', 0));
            return Response::json(true, 'Return request cancelled.');
        }
        throw new BadRequestException('Invalid action.');
    }
}
