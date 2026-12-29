<?php
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/config/database.php';

AuthMiddleware::requireMethod(['GET', 'POST']);
$userId = AuthMiddleware::requireAuth();
$db = getDatabaseConnection();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->prepare('
            SELECT notification_id, category, title, message, link_url, is_read, created_at
            FROM notifications
            WHERE user_id = :uid
            ORDER BY created_at DESC, notification_id DESC
            LIMIT 60
        ');
        $stmt->execute(['uid' => $userId]);
        $rows = $stmt->fetchAll();
        $unread = 0;
        $notifications = [];
        foreach ($rows as $r) {
            $isRead = (bool)$r['is_read'];
            if (!$isRead) $unread++;
            $notifications[] = [
                'notification_id' => (int)$r['notification_id'],
                'category' => $r['category'],
                'title' => $r['title'],
                'message' => $r['message'],
                'link_url' => $r['link_url'] ?? '',
                'is_read' => $isRead,
                'created_at' => $r['created_at'],
            ];
        }
        jsonResponse(true, 'Notifications loaded.', [
            'notifications' => $notifications,
            'unread_count' => $unread,
        ]);
    }

    AuthMiddleware::checkCSRF();
    $data = getRequestData();
    $action = trim((string)($data['action'] ?? ''));

    if ($action === 'mark_read') {
        $id = (int)($data['notification_id'] ?? 0);
        if ($id <= 0) jsonResponse(false, 'Invalid notification ID.', [], 400);
        $db->prepare('UPDATE notifications SET is_read = TRUE WHERE notification_id = :id AND user_id = :uid')
            ->execute(['id' => $id, 'uid' => $userId]);
        jsonResponse(true, 'Marked as read.');
    }

    if ($action === 'mark_all_read') {
        $db->prepare('UPDATE notifications SET is_read = TRUE WHERE user_id = :uid AND is_read = FALSE')
            ->execute(['uid' => $userId]);
        jsonResponse(true, 'All notifications marked as read.');
    }

    jsonResponse(false, 'Invalid action.', [], 400);
} catch (PDOException $e) {
    error_log('Notifications API error: ' . $e->getMessage());
    jsonResponse(false, 'Failed to manage notifications.', [], 500);
}
