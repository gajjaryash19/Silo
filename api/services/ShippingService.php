<?php
declare(strict_types=1);

class ShippingService
{
    private OrderDao $orders;
    private CategoryDao $categories;
    private ProductDao $products;

    public function __construct()
    {
        $this->orders = new OrderDao();
        $this->categories = new CategoryDao();
        $this->products = new ProductDao();
    }

    public function checkPincode(string $rawPincode): array
    {
        $pin = preg_replace('/\D+/', '', trim($rawPincode)) ?? '';
        if (strlen($pin) !== 6) {
            throw new BadRequestException('Enter a valid 6-digit Indian PIN code.');
        }
        $row = $this->orders->findPincode($pin);
        if ($row) {
            return [
                'message' => 'Pincode serviceable.',
                'data' => [
                    'pincode' => $row['pincode'],
                    'serviceable' => (bool)$row['is_serviceable'],
                    'verified_zone' => true,
                    'city' => $row['city'],
                    'state_name' => $row['state_name'],
                    'cod_available' => (bool)$row['cod_available'],
                    'estimated_days' => (int)$row['estimated_days'],
                    'estimated_delivery_date' => gmdate('Y-m-d', time() + (int)$row['estimated_days'] * 86400),
                ],
            ];
        }
        return [
            'message' => 'Estimated delivery window shown for unindexed PIN code (connect a courier API such as Shiprocket for live serviceability).',
            'data' => [
                'pincode' => $pin,
                'serviceable' => true,
                'verified_zone' => false,
                'city' => '',
                'state_name' => '',
                'cod_available' => true,
                'estimated_days' => 5,
                'estimated_delivery_date' => gmdate('Y-m-d', time() + 5 * 86400),
            ],
        ];
    }

    public function trackOrder(int $orderId, string $email, ?int $sessionUid, bool $isStaff): array
    {
        if ($orderId <= 0) {
            throw new BadRequestException('Enter a valid numeric Order ID.');
        }
        $order = $this->orders->findForTracking($orderId);
        if (!$order) {
            throw new NotFoundException('No order found with that ID.');
        }
        $email = strtolower(trim($email));
        $isOwner = $sessionUid !== null && $sessionUid === (int)$order['user_id'];
        $isEmailMatch = $email !== '' && hash_equals(strtolower((string)$order['email']), $email);

        if (!$isOwner && !$isEmailMatch && !$isStaff) {
            throw new ForbiddenException(
                'Enter the email address used for this order (or sign in) to view tracking details.',
                ['email_required' => true]
            );
        }

        return [
            'order' => [
                'order_id' => (int)$order['order_id'],
                'order_date' => $order['order_date'],
                'status' => $order['status'],
                'total_amount' => (float)$order['total_amount'],
                'payment_method' => $order['payment_method'],
            ],
            'shipment' => $this->orders->getShipment($orderId),
            'history' => $this->orders->getStatusHistory($orderId),
        ];
    }

    public function buildSitemapXml(): string
    {
        $base = rtrim(envValue('APP_BASE_URL', 'http://localhost:5173') ?: 'http://localhost:5173', '/');
        $today = gmdate('Y-m-d');
        $urls = [
            ['loc' => "{$base}/", 'priority' => '1.0'],
            ['loc' => "{$base}/products", 'priority' => '0.9'],
            ['loc' => "{$base}/compare", 'priority' => '0.7'],
            ['loc' => "{$base}/imei-checker", 'priority' => '0.8'],
            ['loc' => "{$base}/emi", 'priority' => '0.8'],
            ['loc' => "{$base}/track-order", 'priority' => '0.6'],
            ['loc' => "{$base}/about", 'priority' => '0.5'],
            ['loc' => "{$base}/contact", 'priority' => '0.5'],
            ['loc' => "{$base}/faq", 'priority' => '0.6'],
            ['loc' => "{$base}/policies", 'priority' => '0.4'],
        ];

        try {
            foreach ($this->categories->getAllSlugs() as $slug) {
                $urls[] = ['loc' => "{$base}/products?category=" . rawurlencode((string)$slug), 'priority' => '0.8'];
            }
            foreach ($this->products->getActiveIds() as $pid) {
                $urls[] = ['loc' => "{$base}/products/{$pid}", 'priority' => '0.7'];
            }
        } catch (Throwable $e) {
            ErrorHandler::log($e);
        }

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        foreach ($urls as $u) {
            $loc = htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "  <url><loc>{$loc}</loc><lastmod>{$today}</lastmod><priority>{$u['priority']}</priority></url>\n";
        }
        $xml .= '</urlset>';
        return $xml;
    }
}
