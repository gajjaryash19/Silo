<?php
declare(strict_types=1);

class DeviceSupportController
{
    private DeviceWarrantyService $service;

    public function __construct()
    {
        $this->service = new DeviceWarrantyService();
    }

    public function getDeviceCheck(Request $request): Response
    {
        secureSessionStart();
        $q = trim((string)($request->query['identifier'] ?? $request->query['imei'] ?? $request->query['serial'] ?? ''));
        if ($q === '') {
            return Response::json(true, 'Device checker ready.', [
                'manufacturer_resources' => DeviceWarrantyService::MANUFACTURER_RESOURCES,
            ]);
        }
        $res = $this->service->lookup($q, trim((string)($request->query['type'] ?? 'auto')), $request->userId());
        return Response::json(true, $res['note'], $res);
    }

    public function postDeviceCheck(Request $request): Response
    {
        secureSessionStart();
        $identifier = trim((string)$request->input('identifier', ''));
        if ($identifier === '') {
            throw new BadRequestException('Enter an IMEI number or serial number.');
        }
        $res = $this->service->lookup($identifier, trim((string)$request->input('type', 'auto')), $request->userId());
        return Response::json(true, $res['note'], $res);
    }

    public function getSupport(Request $request): Response
    {
        return Response::json(true, 'Support and warranty records loaded.', $this->service->getUserSupportAndDevices($request->requireUserId()));
    }

    public function postSupport(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'create_ticket') {
            $id = $this->service->createTicket($userId, $request->body);
            return Response::json(true, 'Support ticket created.', ['ticket_id' => $id], 201);
        }
        if ($action === 'reply') {
            $this->service->replyAsCustomer($userId, (int)$request->input('ticket_id', 0), (string)$request->input('body', ''));
            return Response::json(true, 'Reply sent.');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function contact(Request $request): Response
    {
        $id = $this->service->submitContact($request->body);
        return Response::json(true, 'Message received. Our support team will respond shortly.', ['message_id' => $id], 201);
    }
}
