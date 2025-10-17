<?php
// scripts/seed_ap_entry.php
// Create a sample AP (accounts payable) GL entry for testing

require_once __DIR__.'/../api/config/database.php';
require_once __DIR__.'/../api/core/AuditLog.php';
require_once __DIR__.'/../api/services/GLService.php';

$db = new Database();
$audit = new AuditLog($db);
$gl = new GLService($db, $audit);

// Use existing supplier if available
$conn = $db->connect();
$stmt = $conn->prepare("SELECT id, name FROM suppliers ORDER BY id LIMIT 1");
$stmt->execute();
$sup = $stmt->fetch();

if (!$sup) {
    echo "No suppliers found. Please run scripts/seed_suppliers.php first.\n";
    exit(1);
}

$user_id = 1; // created by admin

$data = [
    'date' => date('Y-m-d'),
    'module' => 'ap',
    'document_no' => 'INV-TEST-001',
    'description' => 'ทดสอบสร้างใบเจ้าหนี้ สำหรับ '.$sup['name'],
    'lines' => [
        ['account_code' => '2010', 'debit' => 0, 'credit' => 1000, 'memo' => 'เจ้าหนี้ - สินค้า'],
        ['account_code' => '5010', 'debit' => 1000, 'credit' => 0, 'memo' => 'ต้นทุนขาย']
    ],
    'auto_post' => false
];

try {
    $entry = $gl->createEntry($data, $user_id);
    echo "Created AP entry id: ".($entry['id'] ?? 'unknown')." entry_no: ".($entry['entry_no'] ?? '')."\n";
} catch (Exception $e) {
    echo "Failed to create entry: ".$e->getMessage()."\n";
}

echo "Done.\n";
