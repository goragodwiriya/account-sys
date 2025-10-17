<?php
// scripts/test_post_entry.php
// Logs in and posts a GL entry via the API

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

$entryId = $argv[1] ?? 7;
list($code2, $resp2) = api_post($base.'/gl/entries/'.$entryId.'/post', [], $token, $csrf);
echo "Post entry HTTP $code2\n";
echo "$resp2\n";
