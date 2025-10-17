<?php
require_once __DIR__.'/../api/config/database.php';
require_once __DIR__.'/../api/core/AuditLog.php';
$require_once_path = __DIR__.'/../api/modules/reports/controllers/ReportController.php';
require_once __DIR__.'/../api/core/Auth.php';
require_once __DIR__.'/../api/core/Response.php';
require_once __DIR__.'/../api/services/GLService.php';
require_once __DIR__.'/../api/core/AuditLog.php';

$db = new Database();
$audit = new AuditLog($db);
$gl = new GLService($db, $audit);
try {
    $res = $gl->getTrialBalance('2025-10-01', '2025-10-17');
    var_export($res);
} catch (Exception $e) {
    echo "Exception: ".$e->getMessage()."\n";
}

echo "Done\n";
