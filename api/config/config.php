<?php
// config/config.php
// Central configuration file for the application
// All configuration values should be defined here

// Prevent multiple inclusions
if (defined('CONFIG_LOADED')) {
    return;
}
define('CONFIG_LOADED', true);

// ============================================
// LOAD ENVIRONMENT VARIABLES FIRST
// ============================================

/**
 * Load environment variables from .env file
 * This must be called BEFORE defining constants
 * @param string $path Path to .env file
 */
function load_env($path = null)
{
    if ($path === null) {
        $path = __DIR__.'/../../.env';
    }

    if (!file_exists($path)) {
        return;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        // Skip comments
        if (strpos(trim($line), '#') === 0) {
            continue;
        }

        // Parse KEY=VALUE
        if (strpos($line, '=') !== false) {
            list($key, $value) = explode('=', $line, 2);
            $key = trim($key);
            $value = trim($value);

            // Remove quotes
            $value = trim($value, '"\'');

            // Set environment variable if not already set
            if (!getenv($key)) {
                putenv("{$key}={$value}");
                $_ENV[$key] = $value;
                $_SERVER[$key] = $value;
            }
        }
    }
}

// Load .env file before defining constants
load_env();

// ============================================
// DATABASE CONFIGURATION
// ============================================
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_NAME', getenv('DB_NAME') ?: 'accounting');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_CHARSET', 'utf8mb4');

// ============================================
// APPLICATION CONFIGURATION
// ============================================
define('APP_NAME', 'General Ledger System');
define('APP_VERSION', '2.1.0');
define('APP_ENV', getenv('APP_ENV') ?: 'production'); // development, staging, production
define('APP_DEBUG', getenv('APP_DEBUG') === 'true' ? true : false);
define('APP_TIMEZONE', 'Asia/Bangkok');

// ============================================
// SECURITY CONFIGURATION
// ============================================
define('JWT_SECRET', getenv('JWT_SECRET') ?: 'your-secret-key-change-in-production');
define('JWT_EXPIRY', 86400); // 24 hours in seconds
define('SESSION_LIFETIME', 86400); // 24 hours in seconds
define('CSRF_TOKEN_EXPIRY', 3600); // 1 hour in seconds

// Password requirements
define('PASSWORD_MIN_LENGTH', 6);
define('PASSWORD_REQUIRE_UPPERCASE', false);
define('PASSWORD_REQUIRE_LOWERCASE', false);
define('PASSWORD_REQUIRE_NUMBERS', false);
define('PASSWORD_REQUIRE_SPECIAL', false);

// ============================================
// API CONFIGURATION
// ============================================
define('API_VERSION', 'v1');
define('API_PREFIX', '/api/v1');
define('API_RATE_LIMIT', 1000); // requests per hour
define('API_TIMEOUT', 30); // seconds

// ============================================
// FILE UPLOAD CONFIGURATION
// ============================================
define('UPLOAD_MAX_SIZE', 5242880); // 5MB in bytes
define('UPLOAD_ALLOWED_TYPES', ['pdf', 'jpg', 'jpeg', 'png', 'xlsx', 'xls', 'csv']);
define('UPLOAD_PATH', __DIR__.'/../../uploads/');

// ============================================
// PAGINATION CONFIGURATION
// ============================================
define('DEFAULT_PAGE_SIZE', 20);
define('MAX_PAGE_SIZE', 100);

// ============================================
// DATE & TIME CONFIGURATION
// ============================================
define('DATE_FORMAT', 'Y-m-d');
define('DATETIME_FORMAT', 'Y-m-d H:i:s');
define('DISPLAY_DATE_FORMAT', 'd/m/Y');
define('DISPLAY_DATETIME_FORMAT', 'd/m/Y H:i:s');

// Thai Buddhist Era offset
define('THAI_YEAR_OFFSET', 543);

// ============================================
// ACCOUNTING CONFIGURATION
// ============================================
if (!defined('DEFAULT_CURRENCY')) define('DEFAULT_CURRENCY', 'THB');
if (!defined('APP_CURRENCY_SYMBOL')) define('APP_CURRENCY_SYMBOL', '฿');
if (!defined('DECIMAL_PLACES')) define('DECIMAL_PLACES', 2);
if (!defined('THOUSAND_SEPARATOR')) define('THOUSAND_SEPARATOR', ',');
if (!defined('DECIMAL_SEPARATOR')) define('DECIMAL_SEPARATOR', '.');

// Fiscal year settings
define('FISCAL_YEAR_START_MONTH', 1); // January
define('FISCAL_YEAR_START_DAY', 1);

// ============================================
// EMAIL CONFIGURATION (for future use)
// ============================================
define('MAIL_HOST', getenv('MAIL_HOST') ?: 'smtp.gmail.com');
define('MAIL_PORT', getenv('MAIL_PORT') ?: 587);
define('MAIL_USERNAME', getenv('MAIL_USERNAME') ?: '');
define('MAIL_PASSWORD', getenv('MAIL_PASSWORD') ?: '');
define('MAIL_FROM_ADDRESS', getenv('MAIL_FROM_ADDRESS') ?: 'noreply@example.com');
define('MAIL_FROM_NAME', getenv('MAIL_FROM_NAME') ?: APP_NAME);
define('MAIL_ENCRYPTION', 'tls'); // tls or ssl

// ============================================
// LOGGING CONFIGURATION
// ============================================
define('LOG_PATH', __DIR__.'/../../logs/');
define('LOG_LEVEL', getenv('LOG_LEVEL') ?: 'error'); // debug, info, warning, error
define('LOG_MAX_FILES', 30); // Keep logs for 30 days

// ============================================
// CACHE CONFIGURATION
// ============================================
define('CACHE_ENABLED', false);
define('CACHE_DRIVER', 'file'); // file, redis, memcached
define('CACHE_TTL', 3600); // 1 hour in seconds
define('CACHE_PATH', __DIR__.'/../../cache/');

// ============================================
// CORS CONFIGURATION
// ============================================
define('CORS_ALLOWED_ORIGINS', getenv('CORS_ORIGINS') ?: '*');
define('CORS_ALLOWED_METHODS', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
define('CORS_ALLOWED_HEADERS', 'Content-Type, Authorization, X-CSRF-Token');

// ============================================
// AUDIT LOG CONFIGURATION
// ============================================
define('AUDIT_ENABLED', true);
define('AUDIT_LOG_READS', false); // Log read operations (can be verbose)
define('AUDIT_LOG_WRITES', true); // Log write operations
define('AUDIT_RETENTION_DAYS', 365); // Keep audit logs for 1 year

// ============================================
// BACKUP CONFIGURATION
// ============================================
define('BACKUP_PATH', __DIR__.'/../../backups/');
define('BACKUP_RETENTION_DAYS', 30);
define('BACKUP_COMPRESS', true);

// ============================================
// REPORT CONFIGURATION
// ============================================
define('REPORT_TEMP_PATH', __DIR__.'/../../temp/reports/');
define('REPORT_MAX_ROWS', 10000); // Maximum rows for export
define('REPORT_TIMEOUT', 300); // 5 minutes

// ============================================
// SYSTEM CONFIGURATION
// ============================================
define('MAINTENANCE_MODE', getenv('MAINTENANCE_MODE') === 'true' ? true : false);
define('MAINTENANCE_MESSAGE', 'ระบบอยู่ระหว่างการปรับปรุง กรุณาลองใหม่อีกครั้งในภายหลัง');

// ============================================
// ERROR HANDLING
// ============================================
if (APP_ENV === 'development') {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(E_ALL);
    ini_set('display_errors', 0);
    ini_set('log_errors', 1);
    ini_set('error_log', LOG_PATH.'php-errors.log');
}

// Set timezone
date_default_timezone_set(APP_TIMEZONE);

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get configuration value
 * @param string $key Configuration key
 * @param mixed $default Default value if not found
 * @return mixed
 */
function config($key, $default = null)
{
    return defined($key) ? constant($key) : $default;
}

/**
 * Check if application is in debug mode
 * @return bool
 */
function is_debug()
{
    return APP_DEBUG === true;
}

/**
 * Check if application is in maintenance mode
 * @return bool
 */
function is_maintenance()
{
    return MAINTENANCE_MODE === true;
}

/**
 * Get application environment
 * @return string
 */
function app_env()
{
    return APP_ENV;
}

/**
 * Check if environment is production
 * @return bool
 */
function is_production()
{
    return APP_ENV === 'production';
}

/**
 * Check if environment is development
 * @return bool
 */
function is_development()
{
    return APP_ENV === 'development';
}

/**
 * Format currency value
 * @param float $amount
 * @param bool $showSymbol
 * @return string
 */
function format_currency($amount, $showSymbol = true)
{
    $formatted = number_format(
        $amount,
        DECIMAL_PLACES,
        DECIMAL_SEPARATOR,
        THOUSAND_SEPARATOR
    );

    return $showSymbol ? APP_CURRENCY_SYMBOL.' '.$formatted : $formatted;
}

/**
 * Convert Gregorian year to Buddhist Era
 * @param int $year
 * @return int
 */
function to_buddhist_year($year)
{
    return $year + THAI_YEAR_OFFSET;
}

/**
 * Convert Buddhist Era year to Gregorian
 * @param int $year
 * @return int
 */
function to_gregorian_year($year)
{
    return $year - THAI_YEAR_OFFSET;
}

/**
 * Log message to file
 * @param string $message
 * @param string $level
 */
function log_message($message, $level = 'info')
{
    if (!is_dir(LOG_PATH)) {
        mkdir(LOG_PATH, 0755, true);
    }

    $logFile = LOG_PATH.'app-'.date('Y-m-d').'.log';
    $timestamp = date(DATETIME_FORMAT);
    $logEntry = "[{$timestamp}] [{$level}] {$message}".PHP_EOL;

    file_put_contents($logFile, $logEntry, FILE_APPEND);
}

// ============================================
// VALIDATION
// ============================================

// Validate required configurations
if (is_production() && JWT_SECRET === 'your-secret-key-change-in-production') {
    trigger_error('JWT_SECRET must be changed in production environment', E_USER_WARNING);
}

if (is_production() && APP_DEBUG === true) {
    trigger_error('APP_DEBUG should be false in production environment', E_USER_WARNING);
}

// ============================================
// INITIALIZATION COMPLETE
// ============================================

// Log application start in debug mode
if (is_debug()) {
    log_message('Application initialized - Environment: '.APP_ENV, 'debug');
}
