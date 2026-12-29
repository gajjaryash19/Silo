<?php
declare(strict_types=1);

class CheckoutController
{
    private CheckoutService $service;

    public function __construct()
    {
        $this->service = new CheckoutService();
    }

    public function emi(Request $request): Response
    {
        $amount = isset($request->query['amount']) ? (float)$request->query['amount'] : 50000.0;
        return Response::json(true, 'EMI plans loaded.', $this->service->getEmiOverview($amount));
    }

    public function validateCoupon(Request $request): Response
    {
        $res = $this->service->validateCartCoupon($request->requireUserId(), (string)$request->input('code', ''));
        return Response::json(true, $res['message'], $res);
    }

    public function getGst(Request $request): Response
    {
        return Response::json(true, 'GST records loaded.', $this->service->getUserGstRecords($request->requireUserId()));
    }

    public function postGst(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'save') {
            return Response::json(true, 'GST profile saved.', ['gst_detail_id' => $this->service->saveGstProfile($userId, $request->body)]);
        }
        if ($action === 'delete') {
            $this->service->deleteGstProfile($userId, (int)$request->input('gst_detail_id', 0));
            return Response::json(true, 'GST profile deleted.');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function checkout(Request $request): Response
    {
        $payload = $this->service->placeOrder($request->requireUserId(), $request->body);
        return Response::json(true, 'Order placed successfully!', $payload);
    }
}
