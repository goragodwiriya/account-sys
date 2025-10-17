<?php
// ============================================
// core/AuditLog.php
// Audit logging service
// ============================================

class AuditLog
{
    /**
     * @var mixed
     */
    private $db;

    /**
     * @param Database $database
     */
    public function __construct(Database $database)
    {
        $this->db = $database->connect();
    }

    /**
     * @param $user_id
     * @param $action
     * @param $module
     * @param $record_id
     * @param $table_name
     * @param $changes
     * @return mixed
     */
    public function log($user_id, $action, $module, $record_id, $table_name, $changes = null)
    {
        $stmt = $this->db->prepare("
            INSERT INTO audit_logs (user_id, action, module, record_id, table_name, changes, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");

        $changesJson = $changes ? json_encode($changes, JSON_UNESCAPED_UNICODE) : null;

        return $stmt->execute([
            $user_id,
            $action,
            $module,
            $record_id,
            $table_name,
            $changesJson,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null
        ]);
    }
}
