<?php
// scripts/check_duplicate_sessions.php
// Check for duplicate session IDs and fix them

require_once __DIR__.'/../api/config/database.php';

echo "=== Check Duplicate Sessions ===\n";
echo "Started at: ".date('Y-m-d H:i:s')."\n\n";

try {
    $db = new Database();
    $conn = $db->connect();

    // Check for duplicate session IDs
    $stmt = $conn->prepare("
        SELECT id, COUNT(*) as count
        FROM sessions
        GROUP BY id
        HAVING count > 1
    ");
    $stmt->execute();
    $duplicates = $stmt->fetchAll();

    if (empty($duplicates)) {
        echo "✅ No duplicate session IDs found!\n";
    } else {
        echo "⚠️  Found ".count($duplicates)." duplicate session IDs:\n\n";

        foreach ($duplicates as $dup) {
            echo "Session ID: {$dup['id']} (count: {$dup['count']})\n";

            // Get details of duplicate sessions
            $detailStmt = $conn->prepare("
                SELECT id, user_id, created_at, expires_at, ip_address
                FROM sessions
                WHERE id = ?
                ORDER BY created_at DESC
            ");
            $detailStmt->execute([$dup['id']]);
            $details = $detailStmt->fetchAll();

            foreach ($details as $i => $detail) {
                echo "  [{$i}] User: {$detail['user_id']}, Created: {$detail['created_at']}, Expires: {$detail['expires_at']}, IP: {$detail['ip_address']}\n";
            }

            // Keep the newest one, delete others
            echo "  Action: Keeping newest, deleting ".($dup['count'] - 1)." old entries\n";

            // Delete all but the newest
            $deleteStmt = $conn->prepare("
                DELETE FROM sessions
                WHERE id = ?
                AND created_at < (
                    SELECT max_created FROM (
                        SELECT MAX(created_at) as max_created
                        FROM sessions
                        WHERE id = ?
                    ) as tmp
                )
            ");
            $deleteStmt->execute([$dup['id'], $dup['id']]);
            $deleted = $deleteStmt->rowCount();
            echo "  Deleted: {$deleted} duplicate entries\n\n";
        }

        echo "✅ Cleanup completed!\n";
    }

    // Show session statistics
    echo "\nSession Statistics:\n";
    $stmt = $conn->prepare("
        SELECT
            COUNT(*) as total,
            COUNT(CASE WHEN expires_at > NOW() THEN 1 END) as active,
            COUNT(CASE WHEN expires_at <= NOW() THEN 1 END) as expired,
            COUNT(DISTINCT user_id) as unique_users
        FROM sessions
    ");
    $stmt->execute();
    $stats = $stmt->fetch();

    echo "  Total sessions: {$stats['total']}\n";
    echo "  Active sessions: {$stats['active']}\n";
    echo "  Expired sessions: {$stats['expired']}\n";
    echo "  Unique users: {$stats['unique_users']}\n";

} catch (Exception $e) {
    echo "ERROR: ".$e->getMessage()."\n";
    exit(1);
}

echo "\nFinished at: ".date('Y-m-d H:i:s')."\n";
