<?php
declare(strict_types=1);

abstract class BaseDao
{
    protected PDO $db;

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?? Database::connection();
    }

    public function beginTransaction(): bool
    {
        return $this->db->inTransaction() ? false : $this->db->beginTransaction();
    }

    public function commit(): void
    {
        if ($this->db->inTransaction()) {
            $this->db->commit();
        }
    }

    public function rollBack(): void
    {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }
    }

    public function inTransaction(): bool
    {
        return $this->db->inTransaction();
    }
}
