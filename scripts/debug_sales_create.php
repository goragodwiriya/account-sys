<?php
// scripts/debug_sales_create.php
require_once __DIR__.'/../api/config/database.php';
require_once __DIR__.'/../api/core/Response.php';

$database = new Database();
$db = $database->connect();
$audit = new AuditLog($database);
$gl = new GLService($database, $audit);

$payload = [
    'date' => date('Y-m-d'),
    'document_no' => 'DBG-'.time(),
    'description' => 'Debug sale',
    'module' => 'sales',
    'lines' => [
        ['account_code' => '1010', 'debit' => 5000.00, 'credit' => 0.00, 'memo' => 'รับเงินสด'],
        ['account_code' => '4010', 'debit' => 0.00, 'credit' => 5000.00, 'memo' => 'รายได้']
    ],
    'auto_post' => false
];

try {
    $entry = $gl->createEntry($payload, 1);
    print_r($entry);
} catch (Exception $e) {
    echo "Exception: ".$e->getMessage().PHP_EOL;
}
