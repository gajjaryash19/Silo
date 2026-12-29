<?php
declare(strict_types=1);

class DeviceWarrantyService
{
    public const MANUFACTURER_RESOURCES = [
        [
            'brand' => 'Apple',
            'identifiers' => 'IMEI (iPhone / cellular iPad & Watch) or Serial Number (Mac, Wi-Fi iPad, AirPods, AirTag)',
            'instructions' => 'Find Serial/IMEI in Settings > General > About, on the original box, or dial *#06# on cellular devices.',
            'url' => 'https://checkcoverage.apple.com/',
        ],
        [
            'brand' => 'Samsung',
            'identifiers' => 'IMEI (Galaxy phones / cellular Watch & Tab) or Serial Number (Galaxy Book, Buds, Wi-Fi Tab)',
            'instructions' => 'Dial *#06# for IMEI, or open Settings > About phone/device > Status information.',
            'url' => 'https://www.samsung.com/in/support/warranty/',
        ],
        [
            'brand' => 'Google',
            'identifiers' => 'IMEI (Pixel phones / LTE Watch) or Serial Number (Pixel Tablet, Pixel Buds)',
            'instructions' => 'Dial *#06# or check Settings > About phone > IMEI, or inspect the charging case lid for Buds.',
            'url' => 'https://store.google.com/repair',
        ],
    ];

    private DeviceWarrantyDao $devices;
    private SupportDao $support;
    private UserDao $users;
    private NotificationDao $notifications;
    private ActivityLogDao $logs;

    public function __construct()
    {
        $this->devices = new DeviceWarrantyDao();
        $this->support = new SupportDao();
        $this->users = new UserDao();
        $this->notifications = new NotificationDao();
        $this->logs = new ActivityLogDao();
    }

    public static function validateImeiLuhn(string $imei): bool
    {
        if (!preg_match('/^[0-9]{15}$/', $imei)) {
            return false;
        }
        $sum = 0;
        for ($i = 0; $i < 15; $i++) {
            $digit = (int)$imei[$i];
            if ($i % 2 === 1) {
                $digit *= 2;
                if ($digit > 9) $digit -= 9;
            }
            $sum += $digit;
        }
        return ($sum % 10) === 0;
    }

    public static function normalizeIdentifier(string $raw, string $type): string
    {
        $clean = strtoupper(trim($raw));
        return $type === 'imei'
            ? (preg_replace('/[^0-9]/', '', $clean) ?? '')
            : (preg_replace('/[^A-Z0-9-]/', '', $clean) ?? '');
    }

    public static function computeWarrantyStatus(?string $expiryDate, string $storedStatus = 'active'): array
    {
        if ($storedStatus === 'void') {
            return ['status' => 'Void', 'days_remaining' => null];
        }
        if ($storedStatus === 'pending' || !$expiryDate) {
            return ['status' => 'Pending Activation', 'days_remaining' => null];
        }
        $expTs = strtotime($expiryDate . ' 23:59:59 UTC');
        if ($expTs === false) {
            return ['status' => ucfirst($storedStatus), 'days_remaining' => null];
        }
        $days = (int)floor(($expTs - time()) / 86400);
        if ($days < 0) return ['status' => 'Expired', 'days_remaining' => $days];
        if ($days <= 30) return ['status' => 'Expiring Soon', 'days_remaining' => $days];
        return ['status' => 'Active', 'days_remaining' => $days];
    }

    public function lookup(string $rawIdentifier, string $requestedType = 'auto', ?int $userId = null): array
    {
        $trimmed = strtoupper(trim($rawIdentifier));
        $digitsOnly = preg_replace('/[^0-9]/', '', $trimmed) ?? '';
        $type = $requestedType === 'auto'
            ? ((strlen($digitsOnly) === 15 && preg_match('/^[0-9\s-]+$/', $trimmed)) ? 'imei' : 'serial')
            : ($requestedType === 'imei' ? 'imei' : 'serial');

        $identifier = self::normalizeIdentifier($trimmed, $type);
        $luhnValid = null;
        $tacCode = null;

        if ($type === 'imei') {
            if (!preg_match('/^[0-9]{15}$/', $identifier)) {
                throw new BadRequestException('An IMEI must be exactly 15 numeric digits. For laptops, Wi-Fi tablets, earbuds, or smart tags, switch to Serial Number lookup.');
            }
            $luhnValid = self::validateImeiLuhn($identifier);
            $tacCode = substr($identifier, 0, 8);
        } elseif (strlen($identifier) < 6 || strlen($identifier) > 32) {
            throw new BadRequestException('Enter a valid serial number between 6 and 32 alphanumeric characters.');
        }

        $row = $this->devices->findByIdentifier($identifier);
        $source = $row ? 'internal_registry' : 'not_found';
        $this->devices->logCheck($userId, $type, $identifier, $luhnValid, $tacCode, $source, $row ? (int)$row['device_id'] : null);

        $device = null;
        if ($row) {
            $specs = is_array($row['specifications'])
                ? $row['specifications']
                : (json_decode((string)$row['specifications'], true) ?: []);
            $wState = self::computeWarrantyStatus($row['warranty_expiry_date'] ?? null, (string)($row['warranty_raw_status'] ?? 'pending'));
            $device = [
                'device_id' => (int)$row['device_id'],
                'identifier_type' => $row['identifier_type'],
                'identifier_value' => $row['identifier_value'],
                'product_id' => $row['product_id'] !== null ? (int)$row['product_id'] : null,
                'catalog_product_name' => $row['catalog_product_name'] ?? null,
                'brand_name' => $row['brand_name'],
                'model_name' => $row['model_name'],
                'model_number' => $row['model_number'] ?? '',
                'manufacturer' => $row['manufacturer'] ?: $row['brand_name'],
                'condition' => $row['condition'] ?? 'New',
                'specifications' => $specs,
                'purchase_date' => $row['purchase_date'] ?? null,
                'verified_in_silo_registry' => true,
                'warranty' => $row['warranty_id'] ? [
                    'warranty_provider' => $row['warranty_provider'],
                    'warranty_type' => $row['warranty_type'],
                    'warranty_start_date' => $row['warranty_start_date'],
                    'warranty_expiry_date' => $row['warranty_expiry_date'],
                    'coverage_summary' => $row['coverage_summary'] ?? '',
                    'support_url' => $row['support_url'] ?? '',
                    'status' => $wState['status'],
                    'days_remaining' => $wState['days_remaining'],
                ] : null,
            ];
        }

        return [
            'ok' => true,
            'found' => (bool)$row,
            'lookup_source' => $source,
            'identifier_type' => $type,
            'identifier_value' => $identifier,
            'luhn_valid' => $luhnValid,
            'tac_code' => $tacCode,
            'device' => $device,
            'manufacturer_resources' => self::MANUFACTURER_RESOURCES,
            'note' => $row
                ? 'Verified against the Silo authorized device registry.'
                : 'No record found in Silo\'s internal sold-device registry. Third-party manufacturer warranty APIs are not connected in this environment—use the official brand links below to verify warranty directly.',
        ];
    }

    public function getUserSupportAndDevices(int $userId): array
    {
        $devices = array_map(function ($r) {
            $ws = self::computeWarrantyStatus($r['warranty_expiry_date'] ?? null, (string)($r['warranty_raw_status'] ?? 'pending'));
            return [
                'device_id' => (int)$r['device_id'],
                'identifier_type' => $r['identifier_type'],
                'identifier_value' => $r['identifier_value'],
                'brand_name' => $r['brand_name'],
                'model_name' => $r['model_name'],
                'model_number' => $r['model_number'] ?? '',
                'condition' => $r['condition'],
                'purchase_date' => $r['purchase_date'],
                'order_id' => $r['order_id'] !== null ? (int)$r['order_id'] : null,
                'warranty_provider' => $r['warranty_provider'] ?? '',
                'warranty_type' => $r['warranty_type'] ?? '',
                'warranty_start_date' => $r['warranty_start_date'],
                'warranty_expiry_date' => $r['warranty_expiry_date'],
                'warranty_status' => $ws['status'],
                'days_remaining' => $ws['days_remaining'],
                'coverage_summary' => $r['coverage_summary'] ?? '',
                'support_url' => $r['support_url'] ?? '',
            ];
        }, $this->devices->getUserDevicesRaw($userId));

        return [
            'devices' => $devices,
            'tickets' => $this->support->getUserTicketsWithMessages($userId),
        ];
    }

    public function createTicket(int $userId, array $data): int
    {
        $category = trim((string)($data['category'] ?? 'warranty'));
        if (!in_array($category, ['warranty', 'order', 'return', 'product', 'gst', 'other'], true)) {
            $category = 'other';
        }
        $subject = sanitizeText((string)($data['subject'] ?? ''));
        $body = sanitizeText((string)($data['body'] ?? ''));
        if ($subject === '' || $body === '') {
            throw new BadRequestException('Subject and message are required.');
        }

        $this->support->beginTransaction();
        $ticketId = $this->support->createTicket(
            $userId,
            !empty($data['order_id']) ? (int)$data['order_id'] : null,
            !empty($data['device_id']) ? (int)$data['device_id'] : null,
            $category,
            $subject
        );
        $this->support->addMessage($ticketId, $userId, false, $body);
        $this->support->commit();
        return $ticketId;
    }

    public function replyAsCustomer(int $userId, int $ticketId, string $body): void
    {
        $body = sanitizeText($body);
        if ($ticketId <= 0 || $body === '') {
            throw new BadRequestException('Ticket ID and reply message are required.');
        }
        if (!$this->support->userOwnsTicket($ticketId, $userId)) {
            throw new NotFoundException('Ticket not found.');
        }
        $this->support->beginTransaction();
        $this->support->addMessage($ticketId, $userId, false, $body);
        $this->support->reopenIfResolved($ticketId);
        $this->support->commit();
    }

    public function submitContact(array $data): int
    {
        $name = sanitizeText((string)($data['name'] ?? ''));
        $email = strtolower(sanitizeText((string)($data['email'] ?? '')));
        $subject = sanitizeText((string)($data['subject'] ?? ''));
        $message = sanitizeText((string)($data['message'] ?? ''));

        if ($name === '' || $email === '' || $subject === '' || $message === '') {
            throw new BadRequestException('All fields are required.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequestException('Enter a valid email address.');
        }
        if (strlen($message) < 10) {
            throw new BadRequestException('Message must be at least 10 characters.');
        }
        return $this->support->createContactMessage($name, $email, $subject, $message);
    }

    public function getAdminOverview(): array
    {
        $tickets = $this->support->getAllTicketsWithMessages();
        $devices = array_map(function ($d) {
            $ws = self::computeWarrantyStatus($d['warranty_expiry_date'] ?? null, (string)($d['warranty_raw_status'] ?? 'pending'));
            return [
                'device_id' => (int)$d['device_id'],
                'identifier_type' => $d['identifier_type'],
                'identifier_value' => $d['identifier_value'],
                'order_id' => $d['order_id'] !== null ? (int)$d['order_id'] : null,
                'owner_user_id' => $d['owner_user_id'] !== null ? (int)$d['owner_user_id'] : null,
                'owner_name' => $d['owner_name'] ?? '',
                'owner_email' => $d['owner_email'] ?? '',
                'brand_name' => $d['brand_name'],
                'model_name' => $d['model_name'],
                'model_number' => $d['model_number'] ?? '',
                'condition' => $d['condition'],
                'purchase_date' => $d['purchase_date'],
                'warranty_provider' => $d['warranty_provider'] ?? '',
                'warranty_type' => $d['warranty_type'] ?? 'Manufacturer',
                'warranty_start_date' => $d['warranty_start_date'],
                'warranty_expiry_date' => $d['warranty_expiry_date'],
                'warranty_status' => $ws['status'],
                'coverage_summary' => $d['coverage_summary'] ?? '',
                'support_url' => $d['support_url'] ?? '',
            ];
        }, $this->devices->getAllDevicesRaw());
        $checks = $this->devices->getRecentChecks(80);
        $openTickets = count(array_filter($tickets, fn($t) => in_array($t['status'], ['Open', 'In Progress'], true)));

        return [
            'tickets' => $tickets,
            'devices' => $devices,
            'checks' => $checks,
            'summary' => [
                'open_tickets' => $openTickets,
                'registered_devices' => count($devices),
                'total_checks' => count($checks),
            ],
        ];
    }

    public function replyAsStaff(int $actorId, int $ticketId, string $body, string $nextStatus): void
    {
        $body = sanitizeText($body);
        if ($ticketId <= 0 || $body === '') {
            throw new BadRequestException('Ticket ID and reply text are required.');
        }
        if (!in_array($nextStatus, ['Open', 'In Progress', 'Resolved', 'Closed'], true)) {
            $nextStatus = 'In Progress';
        }
        $this->support->beginTransaction();
        $this->support->addMessage($ticketId, $actorId, true, $body);
        $this->support->updateStatus($ticketId, $nextStatus);
        $tRow = $this->support->findOwnerAndSubject($ticketId);
        $this->support->commit();

        if ($tRow) {
            $this->notifications->create(
                (int)$tRow['user_id'],
                'support',
                "New reply on ticket #{$ticketId}",
                "Support replied to \"{$tRow['subject']}\" (status: {$nextStatus}).",
                '/profile?tab=warranty'
            );
        }
        $this->logs->log($actorId, 'support_ticket.replied', 'support_ticket', $ticketId, ['status' => $nextStatus]);
    }

    public function updateTicketStatus(int $actorId, int $ticketId, string $status): void
    {
        if ($ticketId <= 0 || !in_array($status, ['Open', 'In Progress', 'Resolved', 'Closed'], true)) {
            throw new BadRequestException('Valid ticket ID and status required.');
        }
        $this->support->updateStatus($ticketId, $status);
        $this->logs->log($actorId, 'support_ticket.status_updated', 'support_ticket', $ticketId, ['status' => $status]);
    }

    public function registerDevice(int $actorId, array $data): int
    {
        $type = ($data['identifier_type'] ?? 'imei') === 'serial' ? 'serial' : 'imei';
        $identifier = self::normalizeIdentifier((string)($data['identifier_value'] ?? ''), $type);
        $brand = sanitizeText((string)($data['brand_name'] ?? ''));
        $modelName = sanitizeText((string)($data['model_name'] ?? ''));
        $modelNumber = sanitizeText((string)($data['model_number'] ?? ''));
        $condition = in_array($data['condition'] ?? 'New', ['New', 'Refurbished', 'Open-Box'], true) ? $data['condition'] : 'New';
        $orderId = !empty($data['order_id']) ? (int)$data['order_id'] : null;
        $ownerEmail = strtolower(trim((string)($data['owner_email'] ?? '')));
        $purchaseDate = !empty($data['purchase_date']) ? trim((string)$data['purchase_date']) : null;
        $wProvider = sanitizeText((string)($data['warranty_provider'] ?? ($brand . ' Official Warranty')));
        $wType = in_array($data['warranty_type'] ?? 'Manufacturer', ['Manufacturer', 'Extended', 'Seller'], true) ? $data['warranty_type'] : 'Manufacturer';
        $wStart = !empty($data['warranty_start_date']) ? trim((string)$data['warranty_start_date']) : null;
        $wExpiry = !empty($data['warranty_expiry_date']) ? trim((string)$data['warranty_expiry_date']) : null;
        $coverage = sanitizeText((string)($data['coverage_summary'] ?? '1-year standard manufacturer hardware warranty.'));
        $supportUrl = sanitizeText((string)($data['support_url'] ?? ''));

        if ($type === 'imei' && !self::validateImeiLuhn($identifier)) {
            throw new BadRequestException('Enter a valid 15-digit Luhn-verified IMEI.');
        }
        if ($type === 'serial' && strlen($identifier) < 6) {
            throw new BadRequestException('Serial number must be at least 6 characters.');
        }
        if ($brand === '' || $modelName === '') {
            throw new BadRequestException('Brand and model name are required.');
        }

        $ownerId = $ownerEmail !== '' ? $this->users->findIdByEmail($ownerEmail) : null;

        $this->devices->beginTransaction();
        $deviceId = $this->devices->upsertDevice([
            'type' => $type,
            'val' => $identifier,
            'oid' => $orderId,
            'owner' => $ownerId,
            'brand' => $brand,
            'model' => $modelName,
            'mnum' => $modelNumber,
            'mfr' => $brand,
            'cond' => $condition,
            'pdate' => $purchaseDate,
            'actor' => $actorId,
        ]);
        $wStatus = $wExpiry ? (strtotime($wExpiry) < time() ? 'expired' : 'active') : 'pending';
        $this->devices->upsertWarranty([
            'did' => $deviceId,
            'prov' => $wProvider,
            'wtype' => $wType,
            'wstart' => $wStart,
            'wexp' => $wExpiry,
            'cov' => $coverage,
            'surl' => $supportUrl,
            'st' => $wStatus,
        ]);
        $this->devices->commit();

        $this->logs->log($actorId, 'device.registered', 'device', $deviceId, ['identifier' => $identifier, 'type' => $type]);
        return $deviceId;
    }

    public function deleteDevice(int $actorId, int $deviceId): void
    {
        if ($deviceId <= 0) {
            throw new BadRequestException('Invalid device ID.');
        }
        $this->devices->deleteDevice($deviceId);
        $this->logs->log($actorId, 'device.deleted', 'device', $deviceId);
    }
}
