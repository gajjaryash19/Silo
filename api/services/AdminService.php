<?php
declare(strict_types=1);

class AdminService
{
    private ProductDao $products;
    private OrderDao $orders;
    private UserDao $users;
    private BrandDao $brands;
    private ReturnDao $returns;
    private ReviewDao $reviews;
    private InventoryDao $inventory;
    private RoleDao $roles;
    private CommerceDao $commerce;
    private SupportDao $support;
    private ActivityLogDao $logs;

    public function __construct()
    {
        $this->products = new ProductDao();
        $this->orders = new OrderDao();
        $this->users = new UserDao();
        $this->brands = new BrandDao();
        $this->returns = new ReturnDao();
        $this->reviews = new ReviewDao();
        $this->inventory = new InventoryDao();
        $this->roles = new RoleDao();
        $this->commerce = new CommerceDao();
        $this->support = new SupportDao();
        $this->logs = new ActivityLogDao();
    }

    public function getDashboard(bool $canManageOrders): array
    {
        $stock = $this->inventory->getDashboardStockCounts();
        return [
            'stats' => array_merge([
                'products' => $this->products->countAll(),
                'orders' => $this->orders->countAll(),
                'users' => $this->users->countAll(),
                'brands' => $this->brands->countAll(),
                'revenue' => $canManageOrders ? $this->orders->getNetRevenue() : null,
                'pending_returns' => $this->returns->countPending(),
                'pending_reviews' => $this->reviews->countPending(),
            ], $stock),
            'recent_orders' => $canManageOrders ? $this->orders->getAll(['limit' => 5]) : [],
        ];
    }

    public function getRolesAndPermissions(bool $includeLogs): array
    {
        $payload = [
            'roles' => $this->roles->getAllRoles(),
            'permissions' => $this->roles->getAllPermissions(),
        ];
        if ($includeLogs) {
            $payload['activity_logs'] = $this->logs->getRecent(30);
        }
        return $payload;
    }

    public function getUsers(array $filters): array
    {
        return [
            'users' => $this->users->getAll($filters),
            'roles' => $this->roles->getAllRoles(),
        ];
    }

    public function getUserDetail(int $userId): array
    {
        $detail = $this->users->findDetail($userId);
        if (!$detail) {
            throw new NotFoundException('User not found.');
        }
        return array_merge($detail, ['roles' => $this->roles->getAllRoles()]);
    }

    public function setUserRole(int $actorId, int $targetId, string $roleKey): array
    {
        if ($targetId <= 0 || $roleKey === '' || $roleKey === 'guest') {
            throw new BadRequestException('User ID and valid role are required.');
        }
        if ($targetId === $actorId && $roleKey !== 'admin') {
            throw new BadRequestException('You cannot remove your own Admin role.');
        }
        $role = $this->roles->findByKey($roleKey);
        if (!$role) {
            throw new BadRequestException('Invalid role selected.');
        }
        $isAdmin = $role['role_key'] === 'admin';
        $this->users->updateRole($targetId, (int)$role['role_id'], $isAdmin);
        $this->logs->log($actorId, 'user.role_updated', 'user', $targetId, ['role_key' => $role['role_key']]);

        return [
            'role_id' => (int)$role['role_id'],
            'role_key' => $role['role_key'],
            'role_name' => $role['role_name'],
            'is_admin' => $isAdmin,
        ];
    }

    public function toggleUserActive(int $actorId, int $targetId, bool $isActive): bool
    {
        if ($targetId <= 0) {
            throw new BadRequestException('Invalid user ID.');
        }
        if ($targetId === $actorId && !$isActive) {
            throw new BadRequestException('You cannot deactivate your own account.');
        }
        $this->users->updateActiveStatus($targetId, $isActive);
        $this->logs->log($actorId, $isActive ? 'user.activated' : 'user.deactivated', 'user', $targetId);
        return $isActive;
    }

    public function createStaff(int $actorId, array $data): int
    {
        $fullName = sanitizeText((string)($data['full_name'] ?? ''));
        $email = strtolower(sanitizeText((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');
        $phone = sanitizeText((string)($data['phone_number'] ?? ''));
        $roleKey = trim((string)($data['role_key'] ?? ''));

        if ($fullName === '' || $email === '' || $password === '' || $roleKey === '') {
            throw new BadRequestException('Full name, email, password, and role are required.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequestException('Invalid email address format.');
        }
        if (strlen($password) < 8) {
            throw new BadRequestException('Temporary password must be at least 8 characters.');
        }
        if (!in_array($roleKey, ['admin', 'product_manager', 'order_support_staff'], true)) {
            throw new BadRequestException('Select a valid staff role.');
        }
        if ($this->users->findIdByEmail($email) !== null) {
            throw new BadRequestException('An account with this email already exists.');
        }
        $role = $this->roles->findByKey($roleKey);
        if (!$role) {
            throw new BadRequestException('Invalid staff role.');
        }

        $newId = $this->users->createStaff($fullName, $email, password_hash($password, PASSWORD_DEFAULT), (int)$role['role_id'], $roleKey === 'admin', $phone);
        $this->logs->log($actorId, 'staff.created', 'user', $newId, ['email' => $email, 'role_key' => $roleKey]);
        return $newId;
    }

    public function getSettings(): array
    {
        return $this->commerce->getAllSettings();
    }

    public function saveSetting(int $actorId, string $key, mixed $value): array
    {
        if (!in_array($key, ['store_identity', 'gst_config', 'shipping_config'], true) || !is_array($value)) {
            throw new BadRequestException('Valid setting key and object value are required.');
        }

        if ($key === 'store_identity') {
            $clean = [
                'store_name' => sanitizeText((string)($value['store_name'] ?? 'Silo')) ?: 'Silo',
                'tagline' => sanitizeText((string)($value['tagline'] ?? '')),
                'support_email' => sanitizeText((string)($value['support_email'] ?? '')),
                'support_phone' => sanitizeText((string)($value['support_phone'] ?? '')),
                'registered_address' => sanitizeText((string)($value['registered_address'] ?? '')),
            ];
            if ($clean['support_email'] !== '' && !filter_var($clean['support_email'], FILTER_VALIDATE_EMAIL)) {
                throw new BadRequestException('Support email format is invalid.');
            }
            $group = 'general';
        } elseif ($key === 'gst_config') {
            $gstin = strtoupper(trim((string)($value['seller_gstin'] ?? '')));
            if ($gstin !== '' && !CheckoutService::isValidGstin($gstin)) {
                throw new BadRequestException('Seller GSTIN must be a valid 15-character GSTIN format (or leave blank until finalized).');
            }
            $stateCode = trim((string)($value['registered_state_code'] ?? ''));
            if ($stateCode !== '' && !preg_match('/^[0-9]{2}$/', $stateCode)) {
                throw new BadRequestException('Registered state code must be a 2-digit GST state code (e.g. 24).');
            }
            $rate = (float)($value['default_gst_rate'] ?? 18);
            if ($rate < 0 || $rate > 28) {
                throw new BadRequestException('Default GST rate must be between 0% and 28%.');
            }
            $clean = [
                'legal_entity_name' => sanitizeText((string)($value['legal_entity_name'] ?? '')),
                'seller_gstin' => $gstin,
                'registered_state' => sanitizeText((string)($value['registered_state'] ?? '')),
                'registered_state_code' => $stateCode,
                'default_gst_rate' => $rate,
                'invoice_prefix' => strtoupper(preg_replace('/[^A-Za-z0-9\/-]/', '', (string)($value['invoice_prefix'] ?? 'SILO')) ?: 'SILO'),
                'prices_include_gst' => filter_var($value['prices_include_gst'] ?? true, FILTER_VALIDATE_BOOLEAN),
                'gst_enabled' => filter_var($value['gst_enabled'] ?? true, FILTER_VALIDATE_BOOLEAN),
            ];
            $group = 'tax';
        } else {
            $clean = [
                'free_shipping_threshold' => max(0, (float)($value['free_shipping_threshold'] ?? 1999)),
                'flat_shipping_fee' => max(0, (float)($value['flat_shipping_fee'] ?? 150)),
                'currency' => 'INR',
                'return_window_days' => max(0, min(90, (int)($value['return_window_days'] ?? 7))),
            ];
            $group = 'shipping';
        }

        $this->commerce->upsertSetting($key, $clean, $group, $actorId);
        $this->logs->log($actorId, 'settings.updated', 'website_settings', $key, ['group' => $group]);
        return $this->commerce->getAllSettings();
    }

    public function getEmiConfig(): array
    {
        return [
            'providers' => $this->commerce->getAllEmiProviders(),
            'plans' => $this->commerce->getAllEmiPlans(),
        ];
    }

    public function saveEmiProvider(int $actorId, array $data): int
    {
        $id = (int)($data['provider_id'] ?? 0);
        $name = sanitizeText((string)($data['provider_name'] ?? ''));
        $code = strtoupper(preg_replace('/[^A-Za-z0-9_]/', '_', trim((string)($data['provider_code'] ?? ''))) ?: '');
        $type = trim((string)($data['provider_type'] ?? 'credit_card'));
        $active = filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if ($name === '' || $code === '' || !in_array($type, ['credit_card', 'debit_card', 'cardless'], true)) {
            throw new BadRequestException('Provider name, code, and valid type are required.');
        }
        try {
            $outId = $this->commerce->upsertEmiProvider($id, $name, $code, $type, $active);
        } catch (PDOException $e) {
            if ((string)$e->getCode() === '23505') {
                throw new BadRequestException('A provider with that name or code already exists.');
            }
            throw $e;
        }
        $this->logs->log($actorId, 'emi_provider.saved', 'emi_provider', $outId, ['code' => $code]);
        return $outId;
    }

    public function saveEmiPlan(int $actorId, array $data): int
    {
        $id = (int)($data['plan_id'] ?? 0);
        $providerId = (int)($data['provider_id'] ?? 0);
        $tenure = (int)($data['tenure_months'] ?? 6);
        $isNoCost = filter_var($data['is_no_cost'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($providerId <= 0 || !in_array($tenure, [3, 6, 9, 12, 18, 24], true)) {
            throw new BadRequestException('Select a valid provider and tenure (3, 6, 9, 12, 18, or 24 months).');
        }
        $outId = $this->commerce->upsertEmiPlan($id, [
            'provider_id' => $providerId,
            'label' => sanitizeText((string)($data['label'] ?? '')),
            'tenure_months' => $tenure,
            'is_no_cost' => $isNoCost,
            'annual_interest_rate' => $isNoCost ? 0.0 : max(0.0, min(48.0, (float)($data['annual_interest_rate'] ?? 0))),
            'processing_fee' => max(0.0, (float)($data['processing_fee'] ?? 0)),
            'min_order_amount' => max(0.0, (float)($data['min_order_amount'] ?? 0)),
            'max_order_amount' => isset($data['max_order_amount']) && $data['max_order_amount'] !== '' ? max(0.0, (float)$data['max_order_amount']) : null,
            'is_active' => filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN),
        ]);
        $this->logs->log($actorId, 'emi_plan.saved', 'emi_plan', $outId, ['tenure' => $tenure, 'no_cost' => $isNoCost]);
        return $outId;
    }

    public function deleteEmiPlan(int $actorId, int $planId): void
    {
        if ($planId <= 0) {
            throw new BadRequestException('Invalid plan ID.');
        }
        $this->commerce->deleteEmiPlan($planId);
        $this->logs->log($actorId, 'emi_plan.deleted', 'emi_plan', $planId);
    }

    public function getGstOverview(): array
    {
        $rows = $this->commerce->getAllInvoiceRowsForAdmin();
        $summary = [
            'invoice_count' => count($rows),
            'total_taxable' => 0.0,
            'total_cgst' => 0.0,
            'total_sgst' => 0.0,
            'total_igst' => 0.0,
            'total_billed' => 0.0,
        ];
        $invoices = [];
        foreach ($rows as $r) {
            $summary['total_taxable'] += (float)$r['taxable_amount'];
            $summary['total_cgst'] += (float)$r['cgst_amount'];
            $summary['total_sgst'] += (float)$r['sgst_amount'];
            $summary['total_igst'] += (float)$r['igst_amount'];
            $summary['total_billed'] += (float)$r['total_amount'];
            $invoices[] = [
                'invoice_id' => (int)$r['invoice_id'],
                'order_id' => (int)$r['order_id'],
                'order_status' => $r['order_status'],
                'invoice_number' => $r['invoice_number'],
                'financial_year' => $r['financial_year'],
                'invoice_date' => $r['invoice_date'],
                'buyer_name' => $r['buyer_name'],
                'buyer_gstin' => $r['buyer_gstin'] ?? '',
                'buyer_business_name' => $r['buyer_business_name'] ?? '',
                'place_of_supply' => $r['place_of_supply'] ?? '',
                'tax_type' => $r['tax_type'],
                'taxable_amount' => (float)$r['taxable_amount'],
                'cgst_amount' => (float)$r['cgst_amount'],
                'sgst_amount' => (float)$r['sgst_amount'],
                'igst_amount' => (float)$r['igst_amount'],
                'total_amount' => (float)$r['total_amount'],
            ];
        }

        return [
            'invoices' => $invoices,
            'summary' => $summary,
            'uninvoiced_order_ids' => $this->orders->getUninvoicedOrderIds('DESC'),
            'gst_config' => (new CheckoutService())->getGstConfig(),
        ];
    }

    public function generateMissingInvoices(int $actorId, int $orderId): array
    {
        $checkout = new CheckoutService();
        if ($orderId > 0) {
            $inv = $checkout->generateInvoiceForOrder($orderId);
            $this->logs->log($actorId, 'invoice.generated', 'invoice', $inv['invoice_id'] ?? $orderId, ['order_id' => $orderId]);
            return ['message' => "Invoice {$inv['invoice_number']} ready.", 'data' => ['invoice' => $inv]];
        }
        $ids = $this->orders->getUninvoicedOrderIds('ASC');
        foreach ($ids as $oid) {
            $checkout->generateInvoiceForOrder($oid);
        }
        $this->logs->log($actorId, 'invoice.batch_generated', 'invoice', null, ['count' => count($ids)]);
        return [
            'message' => count($ids) > 0 ? 'Generated ' . count($ids) . ' invoice(s).' : 'All orders already have invoices.',
            'data' => ['generated_count' => count($ids)],
        ];
    }

    public function getCoupons(): array
    {
        return $this->commerce->getAllCoupons();
    }

    public function saveCoupon(int $actorId, array $data): int
    {
        $id = (int)($data['coupon_id'] ?? 0);
        $code = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', trim((string)($data['code'] ?? ''))) ?: '');
        $title = sanitizeText((string)($data['title'] ?? ''));
        $type = ($data['discount_type'] ?? 'percent') === 'fixed' ? 'fixed' : 'percent';
        $val = (float)($data['discount_value'] ?? 0);

        if ($code === '' || $title === '' || $val <= 0) {
            throw new BadRequestException('Coupon code, title, and positive discount value are required.');
        }
        if ($type === 'percent' && $val > 90) {
            throw new BadRequestException('Percentage discount cannot exceed 90%.');
        }

        try {
            $outId = $this->commerce->upsertCoupon($id, [
                'code' => $code,
                'title' => $title,
                'description' => sanitizeText((string)($data['description'] ?? '')),
                'discount_type' => $type,
                'discount_value' => $val,
                'min_order_amount' => max(0.0, (float)($data['min_order_amount'] ?? 0)),
                'max_discount_amount' => isset($data['max_discount_amount']) && $data['max_discount_amount'] !== '' ? max(0.0, (float)$data['max_discount_amount']) : null,
                'usage_limit' => isset($data['usage_limit']) && $data['usage_limit'] !== '' ? max(1, (int)$data['usage_limit']) : null,
                'per_user_limit' => max(1, (int)($data['per_user_limit'] ?? 1)),
                'expires_at' => !empty($data['expires_at']) ? trim((string)$data['expires_at']) : null,
                'is_active' => filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN),
            ]);
        } catch (PDOException $e) {
            if ((string)$e->getCode() === '23505') {
                throw new BadRequestException('A coupon with this code already exists.');
            }
            throw $e;
        }
        $this->logs->log($actorId, 'coupon.saved', 'coupon', $outId, ['code' => $code]);
        return $outId;
    }

    public function deleteCoupon(int $actorId, int $couponId): void
    {
        if ($couponId <= 0) {
            throw new BadRequestException('Invalid coupon ID.');
        }
        $this->commerce->deleteCoupon($couponId);
        $this->logs->log($actorId, 'coupon.deleted', 'coupon', $couponId);
    }

    public function getReports(): array
    {
        $uStats = $this->users->getReportStats();
        return [
            'summary' => [
                'net_revenue' => $this->orders->getNetRevenue(),
                'total_orders' => $this->orders->countAll(),
                'avg_order_value' => $this->orders->getAvgOrderValue(),
                'total_customers' => $uStats['total_customers'],
                'verified_emails' => $uStats['verified_emails'],
                'contact_messages' => $this->support->countContactMessages(),
                'gst_invoices' => $this->commerce->countAllInvoices(),
            ],
            'orders_by_status' => $this->orders->getOrdersByStatusReport(),
            'top_products' => $this->orders->getTopProductsReport(10),
        ];
    }

    public function buildCsvExport(string $type): array
    {
        $stamp = gmdate('Ymd');
        return match ($type) {
            'orders' => [
                "silo-orders-{$stamp}.csv",
                ['Order ID', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Coupon', 'Discount', 'Shipping', 'Total', 'Buyer GSTIN'],
                $this->orders->getOrderReportRows(),
            ],
            'inventory' => [
                "silo-inventory-{$stamp}.csv",
                ['SKU', 'Product', 'Brand', 'Category', 'Color', 'RAM GB', 'Storage GB', 'Price', 'MRP', 'Physical Stock', 'Reserved', 'Low Stock Threshold'],
                $this->inventory->getInventoryReportRows(),
            ],
            'customers' => [
                "silo-customers-{$stamp}.csv",
                ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Email Verified', 'Phone Verified', 'Orders', 'Net Spend', 'Joined'],
                $this->users->getCustomerReportRows(),
            ],
            'invoices' => [
                "silo-gst-invoices-{$stamp}.csv",
                ['Invoice Number', 'FY', 'Order ID', 'Date', 'Buyer', 'Buyer GSTIN', 'Place of Supply', 'Tax Type', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
                $this->commerce->getInvoiceReportRows(),
            ],
            default => throw new BadRequestException('Unknown export type.'),
        };
    }
}
