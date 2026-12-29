<?php
declare(strict_types=1);

class AuthController
{
    private AuthService $service;

    public function __construct()
    {
        $this->service = new AuthService();
    }

    public function me(Request $request): Response
    {
        return Response::json(true, 'Session state fetched.', $this->service->me());
    }

    public function register(Request $request): Response
    {
        $payload = $this->service->register(
            (string)$request->input('full_name', ''),
            (string)$request->input('email', ''),
            (string)$request->input('password', ''),
            (string)$request->input('phone_number', '')
        );
        return Response::json(true, 'Registration successful! Welcome to Silo.', $payload, 201);
    }

    public function login(Request $request): Response
    {
        $payload = $this->service->login(
            (string)$request->input('email', ''),
            (string)$request->input('password', ''),
            !empty($request->body['remember_me'])
        );
        return Response::json(true, 'Login successful!', $payload);
    }

    public function logout(Request $request): Response
    {
        $this->service->logout();
        return Response::json(true, 'Signed out successfully.');
    }

    public function forgotPassword(Request $request): Response
    {
        $res = $this->service->forgotPassword((string)$request->input('email', ''));
        return Response::json(true, $res['message'], $res['data']);
    }

    public function resetPassword(Request $request): Response
    {
        $this->service->resetPassword(
            (string)$request->input('selector', ''),
            (string)$request->input('validator', ''),
            (string)$request->input('new_password', ''),
            (string)$request->input('confirm_password', '')
        );
        return Response::json(true, 'Password successfully reset! You can now sign in.');
    }

    public function otp(Request $request): Response
    {
        $userId = $request->requireUserId();
        $action = trim((string)$request->input('action', ''));
        $channel = trim((string)$request->input('channel', 'email'));

        if ($action === 'verify') {
            $res = $this->service->verifyOtp($userId, $channel, (string)$request->input('code', ''));
            return Response::json(true, ucfirst($channel) . ' verified successfully.', $res);
        }

        $res = $this->service->handleOtp($userId, $action, $channel);
        return Response::json(true, $res['message'], $res['data']);
    }
}
