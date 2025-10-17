<?php
// scripts/test_create_sale.php
// Logs in and creates a sample sales entry via the API

/**
 * @param $url
 * @param $data
 * @param $token
 * @param null $csrf
 */
function api_post($url, $data, $token = null, $csrf = null)
{
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    $headers = ['Content-Type: application/json'];
    if ($token) {
        $headers[] = 'Authorization: Bearer '.$token;
    }

    if ($csrf) {
        $headers[] = 'X-CSRF-Token: '.$csrf;
    }

    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$code, $resp];
}

$base = 'http://localhost/account/api/v1';

// Login
list($code, $resp) = api_post($base.'/auth/login', ['username' => 'admin', 'password' => 'password']);
if ($code !== 200) {
    echo "Login failed ($code): $resp\n";
    exit(1);
}
$data = json_decode($resp, true);
$token = $data['data']['token'];
$csrf = $data['data']['csrf_token'];

// Create sale payload (choose valid account codes from database.sql: 1010 cash, 4010 sales revenue)
$payload = [
    'date' => date('Y-m-d'),
    'document_no' => 'INV-TEST-'.time(),
    'description' => 'ทดสอบการขาย (จากสคริปต์)',
    'lines' => [
        ['account_code' => '1010', 'debit' => 5000.00, 'credit' => 0.00, 'memo' => 'รับเงินสด'],
        ['account_code' => '4010', 'debit' => 0.00, 'credit' => 5000.00, 'memo' => 'รายได้จากการขาย']
    ],
    'auto_post' => false
];

list($code2, $resp2) = api_post($base.'/sales/entries', $payload, $token, $csrf);
echo "Create sale HTTP $code2\n";
echo "$resp2\n";

if ($code2 === 200) {
    $created = json_decode($resp2, true);
    echo "Created entry: ".($created['data']['entry_no'] ?? 'n/a')."\n";
}
