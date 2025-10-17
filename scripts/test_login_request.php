<?php
// scripts/test_login_request.php
// Simple test script to POST to the local API login endpoint

$ch = curl_init('http://localhost/account/api/v1/auth/login');

$data = [
    'username' => 'admin',
    'password' => 'password'
];

curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($response === false) {
    echo 'Curl error: '.curl_error($ch).PHP_EOL;
} else {
    echo "HTTP Code: $httpCode\n";
    echo "Response:\n".$response.PHP_EOL;
}

curl_close($ch);
