<?php
declare(strict_types=1);

class AccountController
{
    private AccountService $service;

    public function __construct()
    {
        $this->service = new AccountService();
    }

    public function getProfile(Request $request): Response
    {
        return Response::json(true, 'Profile loaded.', ['user' => $this->service->getProfile($request->requireUserId())]);
    }

    public function postProfile(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'update_profile') {
            $user = $this->service->updateProfile($userId, $request->body);
            return Response::json(true, 'Profile updated successfully!', ['user' => $user]);
        }
        if ($action === 'change_password') {
            $this->service->changePassword($userId, $request->body);
            return Response::json(true, 'Password updated successfully!');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function getWishlist(Request $request): Response
    {
        return Response::json(true, 'Wishlist loaded.', ['items' => $this->service->getWishlist($request->requireUserId())]);
    }

    public function toggleWishlist(Request $request): Response
    {
        $added = $this->service->toggleWishlist($request->requireUserId(), (int)$request->input('product_id', 0));
        return Response::json(true, $added ? 'Added to wishlist.' : 'Removed from wishlist.', ['added' => $added]);
    }

    public function getAddresses(Request $request): Response
    {
        return Response::json(true, 'Addresses loaded.', $this->service->getAddresses($request->requireUserId()));
    }

    public function postAddresses(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'save') {
            $id = $this->service->saveAddress($userId, $request->body);
            return Response::json(true, 'Address saved.', ['address_id' => $id]);
        }
        if ($action === 'delete') {
            $this->service->deleteAddress($userId, (int)$request->input('address_id', 0));
            return Response::json(true, 'Address removed.');
        }
        throw new BadRequestException('Invalid action.');
    }

    public function getNotifications(Request $request): Response
    {
        return Response::json(true, 'Notifications loaded.', $this->service->getNotifications($request->requireUserId()));
    }

    public function postNotifications(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));

        if ($action === 'mark_read') {
            $this->service->markNotificationRead($userId, (int)$request->input('notification_id', 0));
            return Response::json(true, 'Marked as read.');
        }
        if ($action === 'mark_all_read') {
            $this->service->markAllNotificationsRead($userId);
            return Response::json(true, 'All notifications marked as read.');
        }
        throw new BadRequestException('Invalid action.');
    }
}
