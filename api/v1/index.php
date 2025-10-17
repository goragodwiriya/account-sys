<?php
// ============================================
// api/v1/index.php
// Main API router
// ============================================

// Load dependencies early (use __DIR__ to build reliable paths)
require_once __DIR__.'/../config/database.php';
require_once __DIR__.'/../core/Response.php';
require_once __DIR__.'/../core/Validator.php';
require_once __DIR__.'/../core/Auth.php';
require_once __DIR__.'/../core/AuditLog.php';

// Load services
require_once __DIR__.'/../services/GLService.php';

// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Error handling
error_reporting(E_ALL);
ini_set('display_errors', 0);
set_error_handler(function ($errno, $errstr, $errfile, $errline) {
    throw new ErrorException($errstr, 0, $errno, $errfile, $errline);
});

set_exception_handler(function ($e) {
    error_log($e->getMessage().' in '.$e->getFile().':'.$e->getLine());
    Response::error('เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง', 500);
});

// Start session
session_start();

// Initialize
$database = new Database();
$auth = new Auth($database);
$audit = new AuditLog($database);

// Parse request
$method = $_SERVER['REQUEST_METHOD'];
$full_path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$api_prefix = '/api/v1/';
// Find the API prefix and extract the portion after it
if (strpos($full_path, $api_prefix) !== false) {
    $relative = substr($full_path, strpos($full_path, $api_prefix) + strlen($api_prefix));
} else {
    // Fallback: remove the first occurrence of api/v1
    $relative = str_replace('/api/v1/', '', $full_path);
}
$segments = explode('/', trim($relative, '/'));
// $route is built from first two segments

// Get input
// Read raw body and decode JSON when present
$raw = json_decode(file_get_contents('php://input'), true);
$input = is_array($raw) ? $raw : [];

// Merge query params for GET requests (query params should be allowed)
if ($method === 'GET') {
    // GET params should be available but allow raw body to override
    $input = array_merge($_GET, $input);
}

// For form-encoded requests (typical HTML forms), merge $_POST as a fallback
// Let JSON body values override $_POST when both are present
$input = array_merge($_POST ?? [], $input);

// Normalize route and public routes (no authentication required)
$route = strtolower(trim(($segments[0] ?? '').'/'.($segments[1] ?? ''), '/'));
// Only allow auth/login as public; other routes require authentication
$publicRoutes = ['auth/login'];

if (!in_array($route, $publicRoutes)) {
    // Check authentication
    $token = null;
    $headers = getallheaders();

    if (isset($headers['Authorization'])) {
        $token = str_replace('Bearer ', '', $headers['Authorization']);
    }

    if (!$token || !$auth->validateToken($token)) {
        Response::unauthorized('กรุณาเข้าสู่ระบบ');
    }

    // Check CSRF for state-changing requests
    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'])) {
        $csrfToken = $headers['X-CSRF-Token'] ?? null;
        if (!$csrfToken || !$auth->validateCsrf($csrfToken)) {
            Response::error('CSRF token ไม่ถูกต้อง', 403);
        }
    }
}

// Route handling
try {
    switch ($segments[0]) {
        case 'auth':
            require_once __DIR__.'/../modules/auth/controllers/AuthController.php';
            $controller = new AuthController($database, $auth);
            break;

        case 'gl':
            require_once __DIR__.'/../modules/gl/controllers/GLController.php';
            $controller = new GLController($database, $auth, $audit);
            break;

        case 'sales':
            require_once __DIR__.'/../modules/sales/controllers/SalesController.php';
            $controller = new SalesController($database, $auth, $audit);
            break;

        case 'purchase':
            require_once __DIR__.'/../modules/purchase/controllers/PurchaseController.php';
            $controller = new PurchaseController($database, $auth, $audit);
            break;

        case 'ar':
            require_once __DIR__.'/../modules/ar/controllers/ARController.php';
            $controller = new ARController($database, $auth, $audit);
            break;

        case 'ap':
            require_once __DIR__.'/../modules/ap/controllers/APController.php';
            $controller = new APController($database, $auth, $audit);
            break;

        case 'suppliers':
            require_once __DIR__.'/../modules/suppliers/controllers/SuppliersController.php';
            $controller = new SuppliersController($database, $auth);
            break;

        case 'customers':
            require_once __DIR__.'/../modules/customers/controllers/CustomersController.php';
            $controller = new CustomersController($database, $auth);
            break;

        case 'users':
            require_once __DIR__.'/../modules/users/controllers/UsersController.php';
            $controller = new UsersController($database, $auth);
            break;

        case 'reports':
            require_once __DIR__.'/../modules/reports/controllers/ReportController.php';
            $controller = new ReportController($database, $auth);
            break;

        case 'inventory':
            require_once __DIR__.'/../modules/inventory/controllers/InventoryController.php';
            $controller = new InventoryController($database, $auth, $audit);
            break;

        case 'period':
            require_once __DIR__.'/../modules/period/controllers/PeriodController.php';
            $controller = new PeriodController($database, $auth, $audit);
            break;

        case 'export':
            require_once __DIR__.'/../modules/export/controllers/ExportController.php';
            $controller = new ExportController($database, $auth);
            break;

        case 'settings':
            require_once __DIR__.'/../modules/settings/controllers/SettingsController.php';
            $controller = new SettingsController($database, $auth, $audit);
            break;

        case 'dashboard':
            require_once __DIR__.'/../modules/dashboard/controllers/DashboardController.php';
            $controller = new DashboardController($database, $auth);
            break;

        default:
            Response::notFound('ไม่พบเส้นทาง API');
    }

    // Execute controller method
    // Support routes like /module/resource/{id}/action (e.g. /gl/entries/7/post)
    // If the second segment is numeric assume it's the id and default action to 'index'
    if (isset($segments[1]) && is_numeric($segments[1])) {
        $action = 'index';
        $id = $segments[1];
    } else {
        $action = $segments[1] ?? 'index';
        $id = $segments[2] ?? null;
    }
    // If there's a fourth segment, prefer it as the action if method exists
    if (isset($segments[3]) && method_exists($controller, $segments[3])) {
        $action = $segments[3];
    }

    // Normalize dashed action names to camelCase (e.g. trial-balance -> trialBalance)
    if (!method_exists($controller, $action) && strpos($action, '-') !== false) {
        $camel = preg_replace_callback('/-([a-z])/', function ($m) {return strtoupper($m[1]);}, $action);
        if (method_exists($controller, $camel)) {
            $action = $camel;
        }
    }

    if (!method_exists($controller, $action)) {
        Response::notFound('ไม่พบการทำงานที่ระบุ');
    }

    $controller->$action($id, $input);

} catch (Exception $e) {
    error_log($e->getMessage());
    Response::error($e->getMessage(), 500);
}
