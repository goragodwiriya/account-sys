<?php
// scripts/cleanup_sessions.php
// Clean up expired sessions from database
// Run this script periodically via cron job

require_once __DIR__.'/../api/config/database.php';

echo "=== Session Cleanup Script ===\n";
echo "Started at: ".date('Y-m-d H:i:s')."\n\n";

try {
    $db = new Database();
    $conn = $db->connect();

    // Get statistics before cleanup
    $stmt = $conn->prepare("
        SELECT
            COUNT(*) as total,
            COUNT(CASE WHEN expires_at > NOW() THEN 1 END) as active,
            COUNT(CASE WHEN expires_at <= NOW() THEN 1 END) as expired
        FROM sessions
    ");
    $stmt->execute();
    $before = $stmt->fetch();

    echo "Before cleanup:\n";
    echo "  Total sessions: {$before['total']}\n";
    echo "  Active sessions: {$before['active']}\n";
    echo "  Expired sessions: {$before['expired']}\n\n";

    // Delete expired sessions
    $stmt = $conn->prepare("DELETE FROM sessions WHERE expires_at < NOW()");
    $stmt->execute();
    $deleted = $stmt->rowCount();

    echo "Cleanup result:\n";
    echo "  Deleted: {$deleted} expired sessions\n\n";

    // Get statistics after cleanup
    $stmt = $conn->prepare("SELECT COUNT(*) as total FROM sessions");
    $stmt->execute();
    $after = $stmt->fetch();

    echo "After cleanup:\n";
    echo "  Remaining sessions: {$after['total']}\n\n";

    echo "Cleanup completed successfully!\n";

} catch (Exception $e) {
    echo "ERROR: ".$e->getMessage()."\n";
    exit(1);
}

echo "\nFinished at: ".date('Y-m-d H:i:s')."\n";
