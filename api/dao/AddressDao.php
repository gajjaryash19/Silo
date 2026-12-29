<?php
declare(strict_types=1);

class AddressDao extends BaseDao
{
    public function findByUser(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM addresses WHERE user_id = :uid ORDER BY is_default DESC, created_at DESC');
        $stmt->execute(['uid' => $userId]);
        return array_map(fn($a) => [
            'address_id' => (int)$a['address_id'],
            'label' => $a['label'],
            'recipient_name' => $a['recipient_name'],
            'phone' => $a['phone'],
            'address_line' => $a['address_line'],
            'city' => $a['city'],
            'state_name' => $a['state_name'],
            'state_code' => $a['state_code'] ?? '',
            'pincode' => $a['pincode'],
            'is_default' => (bool)$a['is_default'],
        ], $stmt->fetchAll());
    }

    public function clearDefaultForUser(int $userId): void
    {
        $this->db->prepare('UPDATE addresses SET is_default = FALSE WHERE user_id = :uid')->execute(['uid' => $userId]);
    }

    public function upsert(int $userId, int $addressId, array $data): int
    {
        if ($addressId > 0) {
            $stmt = $this->db->prepare('
                UPDATE addresses
                SET label=:lbl, recipient_name=:name, phone=:phone, address_line=:line,
                    city=:city, state_name=:sname, state_code=:scode, pincode=:pin, is_default=:def
                WHERE address_id=:id AND user_id=:uid
            ');
            $stmt->bindValue('id', $addressId, PDO::PARAM_INT);
        } else {
            $stmt = $this->db->prepare('
                INSERT INTO addresses (user_id, label, recipient_name, phone, address_line, city, state_name, state_code, pincode, is_default)
                VALUES (:uid, :lbl, :name, :phone, :line, :city, :sname, :scode, :pin, :def)
                RETURNING address_id
            ');
        }
        $stmt->bindValue('uid', $userId, PDO::PARAM_INT);
        $stmt->bindValue('lbl', $data['label']);
        $stmt->bindValue('name', $data['recipient_name']);
        $stmt->bindValue('phone', $data['phone']);
        $stmt->bindValue('line', $data['address_line']);
        $stmt->bindValue('city', $data['city']);
        $stmt->bindValue('sname', $data['state_name']);
        $stmt->bindValue('scode', $data['state_code']);
        $stmt->bindValue('pin', $data['pincode']);
        $stmt->bindValue('def', (bool)$data['is_default'], PDO::PARAM_BOOL);
        $stmt->execute();
        return $addressId > 0 ? $addressId : (int)$stmt->fetchColumn();
    }

    public function deleteForUser(int $userId, int $addressId): void
    {
        $this->db->prepare('DELETE FROM addresses WHERE address_id = :id AND user_id = :uid')
            ->execute(['id' => $addressId, 'uid' => $userId]);
    }
}
