<?php
declare(strict_types=1);

class ReviewService
{
    private ReviewDao $reviews;
    private ProductDao $products;

    public function __construct()
    {
        $this->reviews = new ReviewDao();
        $this->products = new ProductDao();
    }

    public function submit(int $userId, int $productId, int $rating, string $comment): void
    {
        $comment = sanitizeText($comment);
        if ($productId <= 0) {
            throw new BadRequestException('Invalid product selection.');
        }
        if ($rating < 1 || $rating > 5) {
            throw new BadRequestException('Rating must be between 1 and 5 stars.');
        }
        if ($comment === '') {
            throw new BadRequestException('Please write a comment for your review.');
        }
        if (!$this->products->exists($productId)) {
            throw new NotFoundException('Product not found.');
        }
        $this->reviews->create($productId, $userId, $rating, $comment);
    }

    public function listAdmin(array $filters): array
    {
        return $this->reviews->getAll($filters);
    }

    public function moderate(int $reviewId, string $action): string
    {
        if ($reviewId <= 0 || $action === '') {
            throw new BadRequestException('Review ID and action are required.');
        }
        if ($action === 'approve') {
            $this->reviews->updateStatus($reviewId, 'approved');
            return 'Review approved.';
        }
        if ($action === 'reject') {
            $this->reviews->updateStatus($reviewId, 'rejected');
            return 'Review rejected.';
        }
        if ($action === 'delete') {
            $this->reviews->delete($reviewId);
            return 'Review deleted.';
        }
        throw new BadRequestException('Invalid moderation action.');
    }
}
