<?php
// scripts/test_all_reports.php
$token = '37ce5757434e46f70262f6aed9c28854fc1ce1e1f653503149fe85aeac5babcd';
/**
 * @param $url
 * @param $token
 */
function call($url, $token)
{
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Authorization: Bearer '.$token]);
    $r = curl_exec($ch);
    $hc = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    echo "URL: $url\nHTTP: $hc\n$r\n\n";
    curl_close($ch);
}
$base = 'http://localhost/account/api/v1';
call($base.'/reports/trial-balance?start_date=2025-10-01&end_date=2025-10-17', $token);
call($base.'/reports/balance-sheet?as_of_date=2025-10-17', $token);
call($base.'/reports/income-statement?start_date=2025-10-01&end_date=2025-10-17', $token);
call($base.'/reports/gl/1010?start_date=2025-10-01&end_date=2025-10-17', $token);
call($base.'/suppliers', $token);
call($base.'/customers', $token);
call($base.'/users', $token);
call($base.'/gl/accounts?is_active=1', $token);
