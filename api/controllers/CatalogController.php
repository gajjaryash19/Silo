<?php
declare(strict_types=1);

class CatalogController
{
    private CatalogService $service;

    public function __construct()
    {
        $this->service = new CatalogService();
    }

    public function home(Request $request): Response
    {
        secureSessionStart();
        return Response::json(true, 'Home data retrieved.', $this->service->getHomePayload($request->userId()));
    }

    public function brands(Request $request): Response
    {
        return Response::json(true, 'Brands retrieved.', ['brands' => $this->service->getBrands()]);
    }

    public function categories(Request $request): Response
    {
        return Response::json(true, 'Categories retrieved.', ['categories' => $this->service->getCategories()]);
    }

    public function products(Request $request): Response
    {
        secureSessionStart();
        $userId = $request->userId();
        if (isset($request->query['id'])) {
            return Response::json(true, 'Product retrieved.', $this->service->getProductDetail((int)$request->query['id'], $userId));
        }
        return Response::json(true, 'Products retrieved.', $this->service->getCatalog($request->query, $userId));
    }

    public function getCompare(Request $request): Response
    {
        secureSessionStart();
        return Response::json(true, 'Comparison loaded.', $this->service->getComparison((string)$request->queryParam('ids', ''), $request->userId()));
    }

    public function postCompare(Request $request): Response
    {
        $msg = $this->service->mutateComparison(
            $request->requireUserId(),
            trim((string)$request->input('action', '')),
            (int)$request->input('product_id', 0)
        );
        return Response::json(true, $msg);
    }
}
