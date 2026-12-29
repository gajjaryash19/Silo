<?php
declare(strict_types=1);

class ShippingController
{
    private ShippingService $service;

    public function __construct()
    {
        $this->service = new ShippingService();
    }

    public function shipping(Request $request): Response
    {
        secureSessionStart();
        if (isset($request->query['pincode'])) {
            $res = $this->service->checkPincode((string)$request->query['pincode']);
            return Response::json(true, $res['message'], $res['data']);
        }
        if (isset($request->query['order_id'])) {
            $payload = $this->service->trackOrder(
                (int)$request->query['order_id'],
                (string)($request->query['email'] ?? ''),
                $request->userId(),
                $request->hasPermission('orders.manage')
            );
            return Response::json(true, 'Tracking details loaded.', $payload);
        }
        throw new BadRequestException('Provide a pincode or order_id query parameter.');
    }

    public function sitemap(Request $request): Response
    {
        return Response::xml($this->service->buildSitemapXml());
    }
}
