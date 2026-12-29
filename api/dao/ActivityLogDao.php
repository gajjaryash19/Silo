<?php
declare(strict_types=1);

class ActivityLogDao extends BaseDao
{
    public function log(
        ?int $userId,
        string $action,
        ?string $entityType = null,
        string|int|null $entityId = null,
        array $metadata = []
    ): void {
        try {
            $stmt = $this->db->prepare('
                INSERT INTO activity_logs (user_id, action, entity_type, entity_id, metadata, ip_address)
                VALUES (:uid, :action, :etype, :eid, :meta::jsonb, :ip)
            ');
            $stmt->execute([
                'uid' => $userId,
                'action' => $action,
                'etype' => $entityType,
                'eid' => $entityId !== null ? (string)$entityId : null,
                'meta' => json_encode($metadata, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}',
                'ip' => $_SERVER['REMOTE_ADDR'] ?? null,
            ]);
        } catch (Throwable $e) {
            ErrorHandler::log($e);
        }
    }

    public function getRecent(int $limit = 25): array
    {
        $stmt = $this->db->prepare('
            SELECT l.log_id, l.user_id, l.action, l.entity_type, l.entity_id,
                   l.metadata, l.ip_address, l.created_at,
                   u.full_name, u.email
            FROM activity_logs l
            LEFT JOIN users u ON u.id = l.user_id
            ORDER BY l.created_at DESC
            LIMIT :limit
        ');
        $stmt->bindValue('limit', max(1, min(100, $limit)), PDO::PARAM_INT);
        $stmt->execute();
        return array_map(fn($r) => [
            'log_id' => (int)$r['log_id'],
            'user_id' => $r['user_id'] !== null ? (int)$r['user_id'] : null,
            'actor_name' => $r['full_name'] ?? 'System',
            'actor_email' => $r['email'] ?? '',
            'action' => $r['action'],
            'entity_type' => $r['entity_type'] ?? '',
            'entity_id' => $r['entity_id'] ?? '',
            'metadata' => is_array($r['metadata']) ? $r['metadata'] : (json_decode((string)$r['metadata'], true) ?: []),
            'ip_address' => $r['ip_address'] ?? '',
            'created_at' => $r['created_at'],
        ], $stmt->fetchAll());
    }
}
