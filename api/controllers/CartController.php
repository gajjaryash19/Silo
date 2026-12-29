<?php
declare(strict_types=1);

class CartController
{
    private CartService $service;

    public function __construct()
    {
        $this->service = new CartService();
    }

    public function getCart(Request $request): Response
    {
        return Response::json(true, 'Cart loaded.', $this->service->getCart($request->requireUserId()));
    }

    public function postCart(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'add') {
            $payload = $this->service->addItem($userId, (int)$request->input('variant_id', 0), (int)$request->input('quantity', 1));
            return Response::json(true, 'Product added to cart!', $payload);
        }
        if ($action === 'update') {
            $res = $this->service->updateItem($userId, (int)$request->input('cart_item_id', 0), (int)$request->input('quantity', 0));
            return Response::json(true, $res['message'], $res['data']);
        }
        if ($action === 'remove') {
            return Response::json(true, 'Item removed from cart.', $this->service->removeItem($userId, (int)$request->input('cart_item_id', 0)));
        }
        if ($action === 'clear') {
            return Response::json(true, 'Cart cleared.', $this->service->clearCart($userId));
        }
        throw new BadRequestException('Invalid action specified.');
    }

    public function getReservations(Request $request): Response
    {
        return Response::json(true, 'Reservation status loaded.', $this->service->getReservationStatus($request->requireUserId()));
    }

    public function postReservations(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'reserve') {
            $res = $this->service->reserveCart($userId, 15);
            return Response::json(true, $res['message'], $res['data']);
        }
        if ($action === 'release') {
            return Response::json(true, 'Reservation released.', $this->service->releaseReservation($userId));
        }
        throw new BadRequestException('Invalid action.');
    }
}
