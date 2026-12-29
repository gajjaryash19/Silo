<?php
declare(strict_types=1);

class NotificationDao extends BaseDao
{
    public function create(int $userId, string $category, string $title, string $message, ?string $linkUrl = null): void
    {
        try {
            $safeCat = in_array($category, ['order', 'payment', 'warranty', 'support', 'promo', 'account'], true)
                ? $category
                : 'order';
            $stmt = $this->db->prepare('
                INSERT INTO notifications (user_id, category, title, message, link_url)
                VALUES (:uid, :cat, :title, :msg, :url)
            ');
            $stmt->execute([
                'uid' => $userId,
                'cat' => $safeCat,
                'title' => $title,
                'msg' => $message,
                'url' => $linkUrl,
            ]);
        } catch (Throwable $e) {
            ErrorHandler::log($e);
        }
    }

    public function getForUser(int $userId, int $limit = 60): array
    {
        $stmt = $this->db->prepare('
            SELECT notification_id, category, title, message, link_url, is_read, created_at
            FROM notifications
            WHERE user_id = :uid
            ORDER BY created_at DESC, notification_id DESC
            LIMIT :lim
        ');
        $stmt->bindValue('uid', $userId, PDO::PARAM_INT);
        $stmt->bindValue('lim', max(1, min(100, $limit)), PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function markRead(int $userId, int $notificationId): void
    {
        $this->db->prepare('UPDATE notifications SET is_read = TRUE WHERE notification_id = :id AND user_id = :uid')
            ->execute(['id' => $notificationId, 'uid' => $userId]);
    }

    public function markAllRead(int $userId): void
    {
        $this->db->prepare('UPDATE notifications SET is_read = TRUE WHERE user_id = :uid AND is_read = FALSE')
            ->execute(['uid' => $userId]);
    }
}
