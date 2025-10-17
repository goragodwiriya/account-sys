<?php
// modules/reports/controllers/ReportController.php
// Simple Report controller exposing trial-balance (others placeholder)

class ReportController
{
    /**
     * @var mixed
     */
    private $db;
    /**
     * @var mixed
     */
    private $auth;
    /**
     * @var mixed
     */
    private $audit;

    /**
     * @param Database $database
     * @param Auth $auth
     */
    public function __construct(Database $database, Auth $auth)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
        $this->audit = new AuditLog($database);
    }

    // /reports/trial-balance
    /**
     * @param $id
     * @param array $input
     */
    public function trialBalance($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $start = $input['start_date'] ?? null;
        $end = $input['end_date'] ?? null;

        if (!$start || !$end) {
            Response::validationError(['date' => ['start_date and end_date are required']]);
        }

        try {
            $stmt = $this->db->prepare(
                "SELECT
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
                ORDER BY a.code"
            );
            $stmt->execute([$start, $end]);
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

            Response::success(['accounts' => $accounts, 'totals' => $totals]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    // placeholders
    /**
     * @param $id
     * @param array $input
     */
    public function balanceSheet($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }
        $asOf = $input['as_of_date'] ?? null;
        if (!$asOf) {
            Response::validationError(['date' => ['as_of_date is required']]);
        }

        try {
            $stmt = $this->db->prepare(
                "SELECT a.code, a.name, a.type, a.balance_side,
                    COALESCE(SUM(CASE WHEN l.debit > 0 THEN l.debit ELSE 0 END),0) as total_debit,
                    COALESCE(SUM(CASE WHEN l.credit > 0 THEN l.credit ELSE 0 END),0) as total_credit
                 FROM gl_accounts a
                 LEFT JOIN gl_lines l ON a.code = l.account_code
                 LEFT JOIN gl_entries e ON l.entry_id = e.id AND e.status = 'posted' AND e.date <= ?
                 WHERE a.is_active = 1
                 GROUP BY a.code, a.name, a.type, a.balance_side
                 ORDER BY a.code"
            );
            $stmt->execute([$asOf]);
            $rows = $stmt->fetchAll();

            $assets = [];
            $liabilities = [];
            $equity = [];
            $totals = ['assets' => 0, 'liabilities' => 0, 'equity' => 0];

            foreach ($rows as $r) {
                $balance = floatval($r['total_debit']) - floatval($r['total_credit']);
                // Normalize sign according to balance_side
                $display = ($r['balance_side'] === 'debit') ? $balance : -$balance;

                $entry = ['code' => $r['code'], 'name' => $r['name'], 'balance' => $display];

                if ($r['type'] === 'asset') {
                    $assets[] = $entry;
                    $totals['assets'] += $display;
                } elseif ($r['type'] === 'liability') {
                    $liabilities[] = $entry;
                    $totals['liabilities'] += abs($display);
                } elseif ($r['type'] === 'equity') {
                    $equity[] = $entry;
                    $totals['equity'] += abs($display);
                }
            }

            Response::success(['as_of_date' => $asOf, 'assets' => $assets, 'liabilities' => $liabilities, 'equity' => $equity, 'totals' => $totals]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    /**
     * @param $id
     * @param array $input
     */
    public function incomeStatement($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }
        $start = $input['start_date'] ?? null;
        $end = $input['end_date'] ?? null;
        if (!$start || !$end) {
            Response::validationError(['date' => ['start_date and end_date are required']]);
        }

        try {
            // Revenue
            $revStmt = $this->db->prepare(
                "SELECT a.code, a.name, COALESCE(SUM(CASE WHEN l.credit>0 THEN l.credit ELSE 0 END),0) - COALESCE(SUM(CASE WHEN l.debit>0 THEN l.debit ELSE 0 END),0) as amount
                 FROM gl_accounts a
                 LEFT JOIN gl_lines l ON a.code = l.account_code
                 LEFT JOIN gl_entries e ON l.entry_id = e.id AND e.status = 'posted' AND e.date BETWEEN ? AND ?
                 WHERE a.type = 'revenue' AND a.is_active = 1
                 GROUP BY a.code, a.name"
            );
            $revStmt->execute([$start, $end]);
            $revenue = $revStmt->fetchAll();

            // Expenses
            $expStmt = $this->db->prepare(
                "SELECT a.code, a.name, COALESCE(SUM(CASE WHEN l.debit>0 THEN l.debit ELSE 0 END),0) - COALESCE(SUM(CASE WHEN l.credit>0 THEN l.credit ELSE 0 END),0) as amount
                 FROM gl_accounts a
                 LEFT JOIN gl_lines l ON a.code = l.account_code
                 LEFT JOIN gl_entries e ON l.entry_id = e.id AND e.status = 'posted' AND e.date BETWEEN ? AND ?
                 WHERE a.type = 'expense' AND a.is_active = 1
                 GROUP BY a.code, a.name"
            );
            $expStmt->execute([$start, $end]);
            $expenses = $expStmt->fetchAll();

            $totals = ['revenue' => 0, 'expenses' => 0, 'net_income' => 0];
            foreach ($revenue as $r) {
                $totals['revenue'] += floatval($r['amount']);
            }

            foreach ($expenses as $e) {
                $totals['expenses'] += floatval($e['amount']);
            }

            $totals['net_income'] = $totals['revenue'] - $totals['expenses'];

            Response::success(['start_date' => $start, 'end_date' => $end, 'revenue' => $revenue, 'expenses' => $expenses, 'totals' => $totals]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    /**
     * General Ledger report: list of entries/lines for an account in a date range
     * GET /reports/gl/{account_code}?start_date=...&end_date=...
     */
    public function generalLedger($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $account = $id ?? ($input['account_code'] ?? null);
        $start = $input['start_date'] ?? null;
        $end = $input['end_date'] ?? null;

        if (!$account || !$start || !$end) {
            Response::validationError(['date' => ['account_code, start_date and end_date are required']]);
        }

        try {
            $stmt = $this->db->prepare(
                "SELECT e.id as entry_id, e.entry_no, e.date, e.description, l.id as line_id, l.account_code, l.debit, l.credit
                 FROM gl_lines l
                 JOIN gl_entries e ON l.entry_id = e.id
                 WHERE l.account_code = ? AND e.status = 'posted' AND e.date BETWEEN ? AND ?
                 ORDER BY e.date, e.id"
            );
            $stmt->execute([$account, $start, $end]);
            $rows = $stmt->fetchAll();

            // compute running balance
            $running = 0.0;
            $res = [];
            foreach ($rows as $r) {
                $running += floatval($r['debit']) - floatval($r['credit']);
                $r['running_balance'] = $running;
                $res[] = $r;
            }

            Response::success(['account' => $account, 'start_date' => $start, 'end_date' => $end, 'lines' => $res]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    // wrapper so /reports/gl/{account} maps cleanly
    /**
     * @param $id
     * @param array $input
     * @return mixed
     */
    public function gl($id = null, $input = [])
    {
        return $this->generalLedger($id, $input);
    }
}
