<?php
// ============================================
// core/Auth.php
// Authentication & authorization handler
// ============================================

class Auth
{
    /**
     * @var mixed
     */
    private $db;
    /**
     * @var mixed
     */
    private $user = null;

    /**
     * @param Database $database
     */
    public function __construct(Database $database)
    {
        $this->db = $database->connect();
    }

    /**
     * @param $username
     * @param $password
     */
    public function login($username, $password)
    {
        $stmt = $this->db->prepare("
            SELECT u.*, r.name as role_name, r.permissions
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.username = ? AND u.is_active = 1
        ");
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            return false;
        }

        // Clean up expired sessions (housekeeping)
        $this->cleanupExpiredSessions();

        // Delete old sessions for this user (optional: limit to 1 active session per user)
        // Uncomment if you want to enforce single session per user
        // $this->deleteUserSessions($user['id']);

        // Update last login
        $updateStmt = $this->db->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
        $updateStmt->execute([$user['id']]);

        // Regenerate PHP session id to avoid session fixation
        session_regenerate_id(true);

        // Create session token
        $token = bin2hex(random_bytes(32));
        $csrf_token = bin2hex(random_bytes(32));
        $session_id = session_id();

        // Check if session already exists
        $checkStmt = $this->db->prepare("SELECT id FROM sessions WHERE id = ?");
        $checkStmt->execute([$session_id]);
        $existingSession = $checkStmt->fetch();

        if ($existingSession) {
            // Update existing session
            $stmt = $this->db->prepare(
                "UPDATE sessions
                 SET user_id = ?, token = ?, csrf_token = ?, ip_address = ?, user_agent = ?, expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR)
                 WHERE id = ?"
            );
            $stmt->execute([
                $user['id'],
                $token,
                $csrf_token,
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null,
                $session_id
            ]);
        } else {
            // Insert new session
            $stmt = $this->db->prepare(
                "INSERT INTO sessions (id, user_id, token, csrf_token, ip_address, user_agent, expires_at)
                 VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))"
            );
            $stmt->execute([
                $session_id,
                $user['id'],
                $token,
                $csrf_token,
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]);
        }

        unset($user['password_hash']);
        return [
            'token' => $token,
            'csrf_token' => $csrf_token,
            'user' => $user
        ];
    }

    /**
     * @param $token
     * @return mixed
     */
    public function validateToken($token)
    {
        $stmt = $this->db->prepare("
            SELECT s.*, u.*, r.name as role_name, r.permissions
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            JOIN roles r ON u.role_id = r.id
            WHERE s.token = ? AND s.expires_at > NOW() AND u.is_active = 1
        ");
        $stmt->execute([$token]);
        $this->user = $stmt->fetch();
        return $this->user !== false;
    }

    /**
     * @return mixed
     */
    public function user()
    {
        return $this->user;
    }

    /**
     * @return mixed
     */
    public function check()
    {
        return $this->user !== null;
    }

    /**
     * @param $permission
     */
    public function hasPermission($permission)
    {
        if (!$this->user) {
            return false;
        }

        $permissions = json_decode($this->user['permissions'], true);
        return in_array('all', $permissions) || in_array($permission, $permissions);
    }

    /**
     * @param $token
     * @return mixed
     */
    public function logout($token)
    {
        $stmt = $this->db->prepare("DELETE FROM sessions WHERE token = ?");
        return $stmt->execute([$token]);
    }

    /**
     * @param $token
     * @return mixed
     */
    public function validateCsrf($token)
    {
        if (!$this->user) {
            return false;
        }

        return $token === $this->user['csrf_token'];
    }

    /**
     * Clean up expired sessions
     * This prevents the sessions table from growing indefinitely
     */
    private function cleanupExpiredSessions()
    {
        try {
            $stmt = $this->db->prepare("DELETE FROM sessions WHERE expires_at < NOW()");
            $stmt->execute();
        } catch (Exception $e) {
            // Log error but don't fail login
            error_log('Session cleanup error: ' . $e->getMessage());
        }
    }

    /**
     * Delete all sessions for a specific user
     * Use this to enforce single session per user
     * @param int $userId
     */
    private function deleteUserSessions($userId)
    {
        try {
            $stmt = $this->db->prepare("DELETE FROM sessions WHERE user_id = ?");
            $stmt->execute([$userId]);
        } catch (Exception $e) {
            // Log error but don't fail login
            error_log('Delete user sessions error: ' . $e->getMessage());
        }
    }

    /**
     * Get session statistics
     * @return array
     */
    public function getSessionStats()
    {
        if (!$this->check()) {
            return null;
        }

        $stmt = $this->db->prepare("
            SELECT
                COUNT(*) as total_sessions,
                COUNT(CASE WHEN expires_at > NOW() THEN 1 END) as active_sessions,
                COUNT(CASE WHEN expires_at <= NOW() THEN 1 END) as expired_sessions
            FROM sessions
        ");
        $stmt->execute();
        return $stmt->fetch();
    }
}
