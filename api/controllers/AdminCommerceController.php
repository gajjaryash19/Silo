<?php
declare(strict_types=1);

class AdminCommerceController
{
    private AdminService $admin;

    public function __construct()
    {
        $this->admin = new AdminService();
    }

    public function getEmi(Request $request): Response
    {
        return Response::json(true, 'EMI configuration loaded.', $this->admin->getEmiConfig());
    }

    public function postEmi(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'save_provider') {
            return Response::json(true, 'EMI provider saved.', ['provider_id' => $this->admin->saveEmiProvider($actorId, $request->body)]);
        }
        if ($action === 'save_plan') {
            return Response::json(true, 'EMI plan saved.', ['plan_id' => $this->admin->saveEmiPlan($actorId, $request->body)]);
        }
        if ($action === 'delete_plan') {
            $this->admin->deleteEmiPlan($actorId, (int)$request->input('plan_id', 0));
            return Response::json(true, 'EMI plan deleted.');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function getGst(Request $request): Response
    {
        return Response::json(true, 'GST invoices loaded.', $this->admin->getGstOverview());
    }

    public function postGst(Request $request): Response
    {
        $actorId = $request->requireUserId();
        if (trim((string)$request->input('action', '')) !== 'generate_missing') {
            throw new BadRequestException('Invalid action.');
        }
        $res = $this->admin->generateMissingInvoices($actorId, (int)$request->input('order_id', 0));
        return Response::json(true, $res['message'], $res['data']);
    }

    public function getPromotions(Request $request): Response
    {
        return Response::json(true, 'Coupons loaded.', ['coupons' => $this->admin->getCoupons()]);
    }

    public function postPromotions(Request $request): Response
    {
        $actorId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'save') {
            return Response::json(true, 'Coupon saved.', ['coupon_id' => $this->admin->saveCoupon($actorId, $request->body)]);
        }
        if ($action === 'delete') {
            $this->admin->deleteCoupon($actorId, (int)$request->input('coupon_id', 0));
            return Response::json(true, 'Coupon deleted.');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function reports(Request $request): Response
    {
        $export = trim((string)$request->queryParam('export', ''));
        if ($export !== '') {
            [$filename, $headers, $rows] = $this->admin->buildCsvExport($export);
            return Response::csv($filename, $headers, $rows);
        }
        return Response::json(true, 'Reports loaded.', $this->admin->getReports());
    }
}
