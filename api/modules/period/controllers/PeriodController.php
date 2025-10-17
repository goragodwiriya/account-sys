<?php
// modules/period/controllers/PeriodController.php
// Accounting period management and closing

class PeriodController
{
    private $db;
    private $auth;
    private $audit;

    public function __construct(Database $database, Auth $auth, AuditLog $audit)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
        $this->audit = $audit;
    }

    // GET /api/v1/period/periods
    public function periods($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            if ($id) {
                $this->getPeriod($id);
            } else {
                $this->listPeriods($input);
            }
        }
    }

    private function listPeriods($input)
    {
        $year = $input['year'] ?? date('Y');

        $stmt = $this->db->prepare("
            SELECT p.*, u.full_name as closed_by_name
            FROM accounting_periods p
            LEFT JOIN users u ON p.closed_by = u.id
            WHERE p.year = ?
            ORDER BY p.period
        ");
        $stmt->execute([$year]);
        $periods = $stmt->fetchAll();

        Response::success(['periods' => $periods]);
    }

    private function getPeriod($id)
    {
        $stmt = $this->db->prepare("
            SELECT p.*, u.full_name as closed_by_name
            FROM accounting_periods p
            LEFT JOIN users u ON p.closed_by = u.id
            WHERE p.id = ?
        ");
        $stmt->execute([$id]);
        $period = $stmt->fetch();

        if (!$period) {
            Response::notFound('ไม่พบงวดบัญชี');
        }

        Response::success($period);
    }

    // POST /api/v1/period/close
    public function close($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('period_id', 'กรุณาระบุงวดบัญชี');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        $this->db->beginTransaction();

        try {
            $user = $this->auth->user();
            $periodId = $input['period_id'];

            // Get period details
            $stmt = $this->db->prepare("SELECT * FROM accounting_periods WHERE id = ?");
            $stmt->execute([$periodId]);
            $period = $stmt->fetch();

            if (!$period) {
                throw new Exception('ไม่พบงวดบัญชี');
            }

            if ($period['status'] !== 'open') {
                throw new Exception('งวดบัญชีนี้ถูกปิดแล้ว');
            }

            // Check if all entries in period are posted
            $draftStmt = $this->db->prepare("
                SELECT COUNT(*) as count
                FROM gl_entries
                WHERE date BETWEEN ? AND ?
                AND status = 'draft'
            ");
            $draftStmt->execute([$period['start_date'], $period['end_date']]);
            $draftCount = $draftStmt->fetch()['count'];

            if ($draftCount > 0) {
                throw new Exception("มีรายการร่าง {$draftCount} รายการ กรุณาบันทึกหรือยกเลิกก่อนปิดงวด");
            }

            // Calculate net income for the period
            $incomeStmt = $this->db->prepare("
                SELECT
                    COALESCE(SUM(CASE WHEN a.type = 'revenue' THEN l.credit - l.debit ELSE 0 END), 0) as revenue,
                    COALESCE(SUM(CASE WHEN a.type = 'expense' THEN l.debit - l.credit ELSE 0 END), 0) as expense
                FROM gl_lines l
                JOIN gl_entries e ON l.entry_id = e.id
                JOIN gl_accounts a ON l.account_code = a.code
                WHERE e.status = 'posted'
                AND e.date BETWEEN ? AND ?
                AND a.type IN ('revenue', 'expense')
            ");
            $incomeStmt->execute([$period['start_date'], $period['end_date']]);
            $income = $incomeStmt->fetch();

            $netIncome = $income['revenue'] - $income['expense'];

            // Close revenue and expense accounts to retained earnings
            if (abs($netIncome) > 0.01) {
                $glService = new GLService(new Database(), $this->audit);

                $closingEntry = [
                    'date' => $period['end_date'],
                    'module' => 'period',
                    'document_no' => 'CLOSE-' . $period['year'] . '-' . str_pad($period['period'], 2, '0', STR_PAD_LEFT),
                    'description' => 'ปิดบัญชีงวด ' . $period['period'] . '/' . $period['year'],
                    'lines' => []
                ];

                // Close revenue accounts
                if ($income['revenue'] > 0) {
                    $closingEntry['lines'][] = [
                        'account_code' => '4010', // Revenue account
                        'debit' => $income['revenue'],
                        'credit' => 0,
                        'memo' => 'ปิดบัญชีรายได้'
                    ];
                }

                // Close expense accounts
                if ($income['expense'] > 0) {
                    $closingEntry['lines'][] = [
                        'account_code' => '5010', // Expense account
                        'debit' => 0,
                        'credit' => $income['expense'],
                        'memo' => 'ปิดบัญชีค่าใช้จ่าย'
                    ];
                }

                // Transfer to retained earnings
                if ($netIncome > 0) {
                    $closingEntry['lines'][] = [
                        'account_code' => '3020', // Retained earnings
                        'debit' => 0,
                        'credit' => $netIncome,
                        'memo' => 'กำไรสุทธิ'
                    ];
                } else {
                    $closingEntry['lines'][] = [
                        'account_code' => '3020', // Retained earnings
                        'debit' => abs($netIncome),
                        'credit' => 0,
                        'memo' => 'ขาดทุนสุทธิ'
                    ];
                }

                $entry = $glService->createEntry($closingEntry, $user['id']);
                $glService->postEntry($entry['id'], $user['id']);
            }

            // Update period status
            $updateStmt = $this->db->prepare("
                UPDATE accounting_periods
                SET status = 'closed', closed_by = ?, closed_at = NOW()
                WHERE id = ?
            ");
            $updateStmt->execute([$user['id'], $periodId]);

            $this->audit->log($user['id'], 'close', 'period', $periodId, 'accounting_periods', [
                'net_income' => $netIncome
            ]);

            $this->db->commit();

            Response::success([
                'period' => $period,
                'net_income' => $netIncome
            ], 'ปิดงวดบัญชีเรียบร้อย');
        } catch (Exception $e) {
            $this->db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    // POST /api/v1/period/reopen
    public function reopen($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('period_id', 'กรุณาระบุงวดบัญชี');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        $this->db->beginTransaction();

        try {
            $user = $this->auth->user();
            $periodId = $input['period_id'];

            // Get period details
            $stmt = $this->db->prepare("SELECT * FROM accounting_periods WHERE id = ?");
            $stmt->execute([$periodId]);
            $period = $stmt->fetch();

            if (!$period) {
                throw new Exception('ไม่พบงวดบัญชี');
            }

            if ($period['status'] === 'locked') {
                throw new Exception('งวดบัญชีนี้ถูกล็อค ไม่สามารถเปิดใหม่ได้');
            }

            // Void closing entry if exists
            $closingStmt = $this->db->prepare("
                SELECT id FROM gl_entries
                WHERE module = 'period'
                AND document_no = ?
                AND status = 'posted'
            ");
            $closingDoc = 'CLOSE-' . $period['year'] . '-' . str_pad($period['period'], 2, '0', STR_PAD_LEFT);
            $closingStmt->execute([$closingDoc]);
            $closingEntry = $closingStmt->fetch();

            if ($closingEntry) {
                $glService = new GLService(new Database(), $this->audit);
                $glService->voidEntry($closingEntry['id'], 'เปิดงวดบัญชีใหม่', $user['id']);
            }

            // Update period status
            $updateStmt = $this->db->prepare("
                UPDATE accounting_periods
                SET status = 'open', closed_by = NULL, closed_at = NULL
                WHERE id = ?
            ");
            $updateStmt->execute([$periodId]);

            $this->audit->log($user['id'], 'reopen', 'period', $periodId, 'accounting_periods');

            $this->db->commit();

            Response::success(null, 'เปิดงวดบัญชีใหม่เรียบร้อย');
        } catch (Exception $e) {
            $this->db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    // POST /api/v1/period/lock
    public function lock($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('period_id', 'กรุณาระบุงวดบัญชี');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $user = $this->auth->user();
            $periodId = $input['period_id'];

            // Get period details
            $stmt = $this->db->prepare("SELECT * FROM accounting_periods WHERE id = ?");
            $stmt->execute([$periodId]);
            $period = $stmt->fetch();

            if (!$period) {
                throw new Exception('ไม่พบงวดบัญชี');
            }

            if ($period['status'] !== 'closed') {
                throw new Exception('ต้องปิดงวดบัญชีก่อนล็อค');
            }

            // Lock period
            $updateStmt = $this->db->prepare("UPDATE accounting_periods SET status = 'locked' WHERE id = ?");
            $updateStmt->execute([$periodId]);

            $this->audit->log($user['id'], 'lock', 'period', $periodId, 'accounting_periods');

            Response::success(null, 'ล็อคงวดบัญชีเรียบร้อย');
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }
}
