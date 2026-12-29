<?php
declare(strict_types=1);

class ReviewController
{
    private ReviewService $service;

    public function __construct()
    {
        $this->service = new ReviewService();
    }

    public function submit(Request $request): Response
    {
        $this->service->submit(
            $request->requireUserId(),
            (int)$request->input('product_id', 0),
            (int)$request->input('rating', 5),
            (string)$request->input('comment', '')
        );
        return Response::json(true, 'Review submitted and pending admin approval.');
    }
}
