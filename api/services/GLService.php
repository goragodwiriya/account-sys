<?php
// ============================================
// services/GLService.php
// General Ledger business logic
// ============================================

class GLService
{
    /**
     * @var mixed
     */
    private $db;
    /**
     * @var mixed
     */
    private $audit;

    /**
     * @param Database $database
     * @param AuditLog $audit
     */
    public function __construct(Database $database, AuditLog $audit)
    {
        $this->db = $database->connect();
        $this->audit = $audit;
    }

    /**
     * @param $data
     * @param $user_id
     * @return mixed
     */
    public function createEntry($data, $user_id)
    {
        // Validate double-entry
        $debitTotal = 0;
        $creditTotal = 0;

        foreach ($data['lines'] as $line) {
            $debitTotal += floatval($line['debit'] ?? 0);
            $creditTotal += floatval($line['credit'] ?? 0);
        }

        if (abs($debitTotal - $creditTotal) > 0.01) {
            throw new Exception('ยอดเดบิตและเครดิตต้องเท่ากัน');
        }

        $this->db->beginTransaction();

        try {
            // Generate entry number
            $entryNo = $this->generateEntryNo($data['module']);

            // Insert entry header
            $stmt = $this->db->prepare("
                INSERT INTO gl_entries (entry_no, date, module, document_no, description, status, created_by)
                VALUES (?, ?, ?, ?, ?, 'draft', ?)
            ");
            $stmt->execute([
                $entryNo,
                $data['date'],
                $data['module'],
                $data['document_no'] ?? null,
                $data['description'],
                $user_id
            ]);

            $entryId = $this->db->lastInsertId();

            // Insert lines
            $lineStmt = $this->db->prepare("
                INSERT INTO gl_lines (entry_id, account_code, debit, credit, memo)
                VALUES (?, ?, ?, ?, ?)
            ");

            foreach ($data['lines'] as $line) {
                $lineStmt->execute([
                    $entryId,
                    $line['account_code'],
                    $line['debit'] ?? 0,
                    $line['credit'] ?? 0,
                    $line['memo'] ?? null
                ]);
            }

            // Auto-post if requested
            if (isset($data['auto_post']) && $data['auto_post']) {
                $this->postEntry($entryId, $user_id);
            }

            // Audit log
            $this->audit->log($user_id, 'create', 'gl', $entryId, 'gl_entries', $data);

            $this->db->commit();

            return $this->getEntry($entryId);

        } catch (Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    /**
     * @param $entry_id
     * @param $user_id
     */
    public function postEntry($entry_id, $user_id)
    {
        $stmt = $this->db->prepare("
            UPDATE gl_entries
            SET status = 'posted', posted_by = ?, posted_at = NOW()
            WHERE id = ? AND status = 'draft'
        ");

        if (!$stmt->execute([$user_id, $entry_id])) {
            throw new Exception('ไม่สามารถบันทึกรายการได้');
        }

        if ($stmt->rowCount() === 0) {
            throw new Exception('รายการนี้ถูกบันทึกไปแล้วหรือไม่พบข้อมูล');
        }

        $this->audit->log($user_id, 'post', 'gl', $entry_id, 'gl_entries');

        return true;
    }

    /**
     * @param $entry_id
     * @return mixed
     */
    public function getEntry($entry_id)
    {
        $stmt = $this->db->prepare("
            SELECT e.*, u.full_name as created_by_name
            FROM gl_entries e
            LEFT JOIN users u ON e.created_by = u.id
            WHERE e.id = ?
        ");
        $stmt->execute([$entry_id]);
        $entry = $stmt->fetch();

        if (!$entry) {
            throw new Exception('ไม่พบรายการ');
        }

        // Get lines
        $lineStmt = $this->db->prepare("
            SELECT l.*, a.name as account_name
            FROM gl_lines l
            JOIN gl_accounts a ON l.account_code = a.code
            WHERE l.entry_id = ?
            ORDER BY l.id
        ");
        $lineStmt->execute([$entry_id]);
        $entry['lines'] = $lineStmt->fetchAll();

        return $entry;
    }

    /**
     * @param $start_date
     * @param $end_date
     */
    public function getTrialBalance($start_date, $end_date)
    {
        $stmt = $this->db->prepare("
            SELECT
                a.code,
                a.name,
                a.type,
                a.balance_side,
                COALESCE(SUM(CASE WHEN l.debit > 0 THEN l.debit ELSE 0 END), 0) as total_debit,
                COALESCE(SUM(CASE WHEN l.credit > 0 THEN l.credit ELSE 0 END), 0) as total_credit
            FROM gl_accounts a
            LEFT JOIN gl_lines l ON a.code = l.account_code
            LEFT JOIN gl_entries e ON l.entry_id = e.id
            WHERE a.is_active = 1
                AND e.status = 'posted'
                AND e.date BETWEEN ? AND ?
            GROUP BY a.code, a.name, a.type, a.balance_side
            HAVING total_debit > 0 OR total_credit > 0
            ORDER BY a.code
        ");

        $stmt->execute([$start_date, $end_date]);
        $accounts = $stmt->fetchAll();

        $totals = ['debit' => 0, 'credit' => 0];

        foreach ($accounts as &$account) {
            $balance = $account['total_debit'] - $account['total_credit'];

            if ($account['balance_side'] === 'debit') {
                $account['debit_balance'] = $balance >= 0 ? $balance : 0;
                $account['credit_balance'] = $balance < 0 ? abs($balance) : 0;
            } else {
                $account['credit_balance'] = abs($balance) >= 0 ? abs($balance) : 0;
                $account['debit_balance'] = $balance > 0 ? $balance : 0;
            }

            $totals['debit'] += $account['debit_balance'];
            $totals['credit'] += $account['credit_balance'];
        }

        return [
            'accounts' => $accounts,
            'totals' => $totals
        ];
    }

    /**
     * @param $module
     */
    private function generateEntryNo($module)
    {
        $prefix = strtoupper(substr($module, 0, 2));
        $year = date('Y');

        $stmt = $this->db->prepare("
            SELECT entry_no FROM gl_entries
            WHERE entry_no LIKE ?
            ORDER BY id DESC LIMIT 1
        ");
        $stmt->execute(["{$prefix}-{$year}-%"]);
        $last = $stmt->fetch();

        if ($last) {
            preg_match('/(\d+)$/', $last['entry_no'], $matches);
            $number = intval($matches[1] ?? 0) + 1;
        } else {
            $number = 1;
        }

        return sprintf("%s-%s-%04d", $prefix, $year, $number);
    }

    /**
     * @param $entry_id
     * @param $reason
     * @param $user_id
     */
    public function voidEntry($entry_id, $reason, $user_id)
    {
        $this->db->beginTransaction();

        try {
            $stmt = $this->db->prepare("
                UPDATE gl_entries
                SET status = 'void', voided_by = ?, voided_at = NOW(), void_reason = ?
                WHERE id = ? AND status = 'posted'
            ");

            if (!$stmt->execute([$user_id, $reason, $entry_id])) {
                throw new Exception('ไม่สามารถยกเลิกรายการได้');
            }

            if ($stmt->rowCount() === 0) {
                throw new Exception('ไม่พบรายการหรือรายการถูกยกเลิกแล้ว');
            }

            $this->audit->log($user_id, 'void', 'gl', $entry_id, 'gl_entries', ['reason' => $reason]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }
}
