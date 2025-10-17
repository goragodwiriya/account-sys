<?php
// scripts/db_check.php - quick diagnostic to verify DB connection and users
require_once __DIR__.'/../api/config/database.php';

try {
    $db = new Database();
    $pdo = $db->connect();

    $stmt = $pdo->query("SELECT id, username, email, full_name, role_id, is_active FROM users LIMIT 10");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (empty($rows)) {
        echo "No users found in the database.\n";
    } else {
        echo "Users:\n";
        foreach ($rows as $r) {
            echo sprintf("- id=%s username=%s email=%s full_name=%s role_id=%s active=%s\n", $r['id'], $r['username'], $r['email'], $r['full_name'], $r['role_id'], $r['is_active']);
        }
    }
} catch (Exception $e) {
    echo "DB connection or query failed: ".$e->getMessage()."\n";
}
