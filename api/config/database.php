<?php
// config/database.php
// Database configuration and connection management

// Load configuration
require_once __DIR__.'/config.php';

class Database
{
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $charset;
    public $conn;

    public function __construct()
    {
        // Use configuration constants
        $this->host = DB_HOST;
        $this->db_name = DB_NAME;
        $this->username = DB_USER;
        $this->password = DB_PASS;
        $this->charset = DB_CHARSET;
    }

    public function connect()
    {
        $this->conn = null;

        try {
            $dsn = "mysql:host={$this->host};dbname={$this->db_name};charset={$this->charset}";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_PERSISTENT => false
            ];

            $this->conn = new PDO($dsn, $this->username, $this->password, $options);

            // Log successful connection in debug mode
            if (is_debug()) {
                log_message('Database connection established', 'debug');
            }

        } catch (PDOException $e) {
            // Log error
            log_message('Database connection failed: '.$e->getMessage(), 'error');

            // Show detailed error in development
            if (is_development()) {
                throw new Exception('Database Connection Error: '.$e->getMessage());
            }

            // Generic error in production
            throw new Exception('การเชื่อมต่อกับฐานข้อมูลล้มเหลว');
        }

        return $this->conn;
    }

    /**
     * Close database connection
     */
    public function disconnect()
    {
        $this->conn = null;

        if (is_debug()) {
            log_message('Database connection closed', 'debug');
        }
    }

    /**
     * Get database connection info (for debugging)
     * @return array
     */
    public function getConnectionInfo()
    {
        if (!is_debug()) {
            return ['error' => 'Only available in debug mode'];
        }

        return [
            'host' => $this->host,
            'database' => $this->db_name,
            'charset' => $this->charset,
            'connected' => $this->conn !== null
        ];
    }
}
