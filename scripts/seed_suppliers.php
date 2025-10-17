<?php
// scripts/seed_suppliers.php
// Seed sample suppliers into the suppliers table

require_once __DIR__.'/../api/config/database.php';

$db = new Database();
$conn = $db->connect();

$samples = [
    ['code' => 'SUP001', 'name' => 'บริษัท เอ นิวเทค จำกัด', 'tax_id' => '0105550123456', 'phone' => '021234567', 'email' => 'contact@anewtech.co.th', 'contact_person' => 'นายวรพล', 'credit_days' => 30, 'ap_account_code' => '2010'],
    ['code' => 'SUP002', 'name' => 'บริษัท บี ซัพพลายส์ จำกัด', 'tax_id' => '0105550654321', 'phone' => '022345678', 'email' => 'sales@bsupplies.co.th', 'contact_person' => 'นางสาวอรทัย', 'credit_days' => 15, 'ap_account_code' => '2010'],
    ['code' => 'SUP003', 'name' => 'บริษัท ซี เซอร์วิส จำกัด', 'tax_id' => '0105550987654', 'phone' => '023456789', 'email' => 'info@cservice.co.th', 'contact_person' => 'นายสมชาย', 'credit_days' => 45, 'ap_account_code' => '2010'],
    ['code' => 'SUP004', 'name' => 'ห้างหุ้นส่วนจำกัด ดี เทรดดิ้ง', 'tax_id' => '0105550112233', 'phone' => '024567890', 'email' => 'support@dtrading.co.th', 'contact_person' => 'นางสาววิภา', 'credit_days' => 60, 'ap_account_code' => '2010'],
    ['code' => 'SUP005', 'name' => 'บริษัท อี คอนซัลท์ จำกัด', 'tax_id' => '0105550777766', 'phone' => '025678901', 'email' => 'hello@econsult.co.th', 'contact_person' => 'นายธนา', 'credit_days' => 30, 'ap_account_code' => '2010']
];

foreach ($samples as $s) {
    // Check if supplier with the same code exists
    $stmt = $conn->prepare("SELECT id FROM suppliers WHERE code = ? LIMIT 1");
    $stmt->execute([$s['code']]);
    $row = $stmt->fetch();
    if ($row) {
        echo "Skipped existing supplier code: {$s['code']} (id: {$row['id']})\n";
        continue;
    }

    $insert = $conn->prepare("INSERT INTO suppliers (code, name, tax_id, address, phone, email, contact_person, credit_days, ap_account_code, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())");
    $address = '';
    try {
        $insert->execute([
            $s['code'], $s['name'], $s['tax_id'], $address, $s['phone'], $s['email'], $s['contact_person'], $s['credit_days'], $s['ap_account_code']
        ]);
        $id = $conn->lastInsertId();
        echo "Inserted supplier {$s['code']} (id: $id)\n";
    } catch (Exception $e) {
        echo "Failed to insert {$s['code']}: ".$e->getMessage()."\n";
    }
}

echo "Done.\n";
