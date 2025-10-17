<?php
// modules/gl/controllers/GLController.php
// General Ledger API Controller

class GLController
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
     * @var mixed
     */
    private $glService;

    /**
     * @param Database $database
     * @param Auth $auth
     * @param AuditLog $audit
     */
    public function __construct(Database $database, Auth $auth, AuditLog $audit)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
        $this->audit = $audit;
        $this->glService = new GLService($database, $audit);
    }

    // GET /api/v1/gl/entries - List GL entries with pagination
    /**
     * @param $id
     * @param array $input
     */
    public function entries($id = null, $input = [])
    {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($id) {
                $this->getEntry($id);
            } else {
                $this->listEntries($input);
            }
        } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $this->createEntry($input);
        }
    }

    /**
     * @param $input
     */
    private function listEntries($input)
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        $page = intval($input['page'] ?? 1);
        $perPage = intval($input['per_page'] ?? 25);
        $offset = ($page - 1) * $perPage;

        // Build filters
        $where = ['e.status != "void"'];
        $params = [];

        if (!empty($input['date_from'])) {
            $where[] = 'e.date >= ?';
            $params[] = $input['date_from'];
        }

        if (!empty($input['date_to'])) {
            $where[] = 'e.date <= ?';
            $params[] = $input['date_to'];
        }

        if (!empty($input['module'])) {
            $where[] = 'e.module = ?';
            $params[] = $input['module'];
        }

        if (!empty($input['status'])) {
            $where[] = 'e.status = ?';
            $params[] = $input['status'];
        }

        if (!empty($input['search'])) {
            $where[] = '(e.entry_no LIKE ? OR e.document_no LIKE ? OR e.description LIKE ?)';
            $searchTerm = '%'.$input['search'].'%';
            $params[] = $searchTerm;
            $params[] = $searchTerm;
            $params[] = $searchTerm;
        }

        $whereClause = implode(' AND ', $where);

        // Get total count
        $countStmt = $this->db->prepare("SELECT COUNT(*) as total FROM gl_entries e WHERE $whereClause");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];

        // Get entries
        $stmt = $this->db->prepare("
            SELECT
                e.*,
                u.full_name as created_by_name,
                p.full_name as posted_by_name
            FROM gl_entries e
            LEFT JOIN users u ON e.created_by = u.id
            LEFT JOIN users p ON e.posted_by = p.id
            WHERE $whereClause
            ORDER BY e.date DESC, e.id DESC
            LIMIT $perPage OFFSET $offset
        ");
        $stmt->execute($params);
        $entries = $stmt->fetchAll();

        // Get line counts for each entry
        foreach ($entries as &$entry) {
            $lineStmt = $this->db->prepare("
                SELECT COUNT(*) as line_count,
                       SUM(debit) as total_debit,
                       SUM(credit) as total_credit
                FROM gl_lines WHERE entry_id = ?
            ");
            $lineStmt->execute([$entry['id']]);
            $lineData = $lineStmt->fetch();
            $entry['line_count'] = $lineData['line_count'];
            $entry['total_debit'] = $lineData['total_debit'];
            $entry['total_credit'] = $lineData['total_credit'];
        }

        Response::success([
            'entries' => $entries,
            'pagination' => [
                'total' => $total,
                'per_page' => $perPage,
                'current_page' => $page,
                'total_pages' => ceil($total / $perPage)
            ]
        ]);
    }

    /**
     * @param $id
     */
    private function getEntry($id)
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        try {
            $entry = $this->glService->getEntry($id);
            Response::success($entry);
        } catch (Exception $e) {
            Response::notFound($e->getMessage());
        }
    }

    /**
     * @param $input
     */
    private function createEntry($input)
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        // Validate input
        $validator = new Validator($input);
        $validator
            ->required('date', 'กรุณาระบุวันที่')
            ->date('date')
            ->required('module', 'กรุณาระบุโมดูล')
            ->required('description', 'กรุณาระบุรายละเอียด')
            ->required('lines', 'กรุณาระบุรายการบัญชี');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Validate lines
        if (!is_array($input['lines']) || count($input['lines']) < 2) {
            Response::validationError(['lines' => ['ต้องมีอย่างน้อย 2 รายการ']]);
        }

        foreach ($input['lines'] as $i => $line) {
            if (empty($line['account_code'])) {
                Response::validationError(["lines.$i" => ['กรุณาระบุรหัสบัญชี']]);
            }
            if (!isset($line['debit']) && !isset($line['credit'])) {
                Response::validationError(["lines.$i" => ['กรุณาระบุยอดเดบิตหรือเครดิต']]);
            }
        }

        try {
            $user = $this->auth->user();
            $entry = $this->glService->createEntry($input, $user['id']);
            Response::success($entry, 'บันทึกรายการสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // POST /api/v1/gl/entries/{id}/post - Post a GL entry
    /**
     * @param $id
     * @param $input
     */
    public function post($id, $input)
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        try {
            $user = $this->auth->user();
            $this->glService->postEntry($id, $user['id']);
            Response::success(null, 'บันทึกรายการสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // POST /api/v1/gl/entries/{id}/void - Void a GL entry
    /**
     * @param $id
     * @param $input
     */
    public function void($id, $input)
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('reason', 'กรุณาระบุเหตุผลในการยกเลิก');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $user = $this->auth->user();
            $this->glService->voidEntry($id, $input['reason'], $user['id']);
            Response::success(null, 'ยกเลิกรายการสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // GET /api/v1/gl/accounts - List chart of accounts
    /**
     * @param $id
     * @param array $input
     */
    public function accounts($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('gl')) {
            Response::forbidden();
        }

        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            if ($id) {
                $stmt = $this->db->prepare("SELECT * FROM gl_accounts WHERE id = ?");
                $stmt->execute([$id]);
                $account = $stmt->fetch();

                if (!$account) {
                    Response::notFound('ไม่พบบัญชี');
                }

                Response::success($account);
            } else {
                $where = ['1=1'];
                $params = [];

                if (isset($input['is_active'])) {
                    $where[] = 'is_active = ?';
                    $params[] = $input['is_active'];
                }

                if (!empty($input['type'])) {
                    $where[] = 'type = ?';
                    $params[] = $input['type'];
                }

                $whereClause = implode(' AND ', $where);

                $stmt = $this->db->prepare("SELECT * FROM gl_accounts WHERE $whereClause ORDER BY code");
                $stmt->execute($params);
                $accounts = $stmt->fetchAll();

                Response::success(['accounts' => $accounts]);
            }
            return;
        }

        // Create / Update / Delete
        if ($method === 'POST') {
            if (!$this->auth->hasPermission('gl')) {
                Response::forbidden();
            }

            $validator = new Validator($input);
            $validator->required('code', 'กรุณาระบุรหัส')
                ->required('name', 'กรุณาระบุชื่อ')
                ->required('type', 'กรุณาระบุประเภท')
                ->required('balance_side', 'กรุณาระบุด้านยอดคงเหลือ');

            if ($validator->fails()) {
                Response::validationError($validator->errors());
            }

            try {
                $stmt = $this->db->prepare("INSERT INTO gl_accounts (code, name, name_en, type, category, parent_id, is_active, is_system, balance_side, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, NOW())");
                $stmt->execute([
                    $input['code'],
                    $input['name'],
                    $input['name_en'] ?? null,
                    $input['type'],
                    $input['category'] ?? null,
                    $input['parent_id'] ?? null,
                    $input['is_active'] ?? 1,
                    $input['balance_side']
                ]);
                $id = $this->db->lastInsertId();
                $stmt = $this->db->prepare("SELECT * FROM gl_accounts WHERE id = ?");
                $stmt->execute([$id]);
                Response::success($stmt->fetch(), 'เพิ่มบัญชีสำเร็จ');
            } catch (Exception $e) {
                Response::error($e->getMessage(), 500);
            }
            return;
        }

        if ($method === 'PUT' || $method === 'PATCH') {
            if (!$id) {
                Response::methodNotAllowed();
            }

            if (!$this->auth->hasPermission('gl')) {
                Response::forbidden();
            }

            $validator = new Validator($input);
            $validator->required('code', 'กรุณาระบุรหัส')
                ->required('name', 'กรุณาระบุชื่อ')
                ->required('type', 'กรุณาระบุประเภท')
                ->required('balance_side', 'กรุณาระบุด้านยอดคงเหลือ');

            if ($validator->fails()) {
                Response::validationError($validator->errors());
            }

            try {
                $stmt = $this->db->prepare("UPDATE gl_accounts SET code = ?, name = ?, name_en = ?, type = ?, category = ?, parent_id = ?, is_active = ?, updated_at = NOW(), balance_side = ? WHERE id = ?");
                $stmt->execute([
                    $input['code'],
                    $input['name'],
                    $input['name_en'] ?? null,
                    $input['type'],
                    $input['category'] ?? null,
                    $input['parent_id'] ?? null,
                    $input['is_active'] ?? 1,
                    $input['balance_side'],
                    $id
                ]);
                $stmt = $this->db->prepare("SELECT * FROM gl_accounts WHERE id = ?");
                $stmt->execute([$id]);
                Response::success($stmt->fetch(), 'แก้ไขบัญชีสำเร็จ');
            } catch (Exception $e) {
                Response::error($e->getMessage(), 500);
            }
            return;
        }

        if ($method === 'DELETE') {
            if (!$id) {
                Response::methodNotAllowed();
            }

            if (!$this->auth->hasPermission('gl')) {
                Response::forbidden();
            }

            // prevent deleting system accounts
            $check = $this->db->prepare("SELECT is_system FROM gl_accounts WHERE id = ? LIMIT 1");
            $check->execute([$id]);
            $row = $check->fetch();
            if (!$row) {
                Response::notFound('ไม่พบบัญชี');
            }

            if ($row['is_system']) {
                Response::error('บัญชีระบบไม่สามารถลบได้', 403);
            }

            $stmt = $this->db->prepare("UPDATE gl_accounts SET is_active = 0, updated_at = NOW() WHERE id = ?");
            $stmt->execute([$id]);
            Response::success(null, 'ลบบัญชีเรียบร้อย');
            return;
        }
    }

    // GET /api/v1/gl/trial-balance - Generate trial balance
    /**
     * @param $id
     * @param array $input
     */
    public function trialBalance($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator
            ->required('start_date', 'กรุณาระบุวันที่เริ่มต้น')
            ->date('start_date')
            ->required('end_date', 'กรุณาระบุวันที่สิ้นสุด')
            ->date('end_date');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $result = $this->glService->getTrialBalance($input['start_date'], $input['end_date']);
            Response::success($result);
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // GET /api/v1/gl/balance-sheet - Generate balance sheet
    /**
     * @param $id
     * @param array $input
     */
    public function balanceSheet($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('as_of_date', 'กรุณาระบุวันที่')
            ->date('as_of_date');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $asOfDate = $input['as_of_date'];

            // Get account balances
            $stmt = $this->db->prepare("
                SELECT
                    a.code,
                    a.name,
                    a.type,
                    a.category,
                    a.balance_side,
                    COALESCE(SUM(l.debit), 0) - COALESCE(SUM(l.credit), 0) as balance
                FROM gl_accounts a
                LEFT JOIN gl_lines l ON a.code = l.account_code
                LEFT JOIN gl_entries e ON l.entry_id = e.id
                WHERE a.is_active = 1
                    AND a.type IN ('asset', 'liability', 'equity')
                    AND e.status = 'posted'
                    AND e.date <= ?
                GROUP BY a.code, a.name, a.type, a.category, a.balance_side
                HAVING ABS(balance) > 0.01
                ORDER BY a.type, a.code
            ");
            $stmt->execute([$asOfDate]);
            $accounts = $stmt->fetchAll();

            $balanceSheet = [
                'assets' => [],
                'liabilities' => [],
                'equity' => [],
                'totals' => [
                    'assets' => 0,
                    'liabilities' => 0,
                    'equity' => 0
                ]
            ];

            foreach ($accounts as $account) {
                $balance = $account['balance_side'] === 'debit' ? $account['balance'] : -$account['balance'];
                $account['balance'] = abs($balance);

                if ($account['type'] === 'asset') {
                    $balanceSheet['assets'][] = $account;
                    $balanceSheet['totals']['assets'] += $account['balance'];
                } elseif ($account['type'] === 'liability') {
                    $balanceSheet['liabilities'][] = $account;
                    $balanceSheet['totals']['liabilities'] += $account['balance'];
                } elseif ($account['type'] === 'equity') {
                    $balanceSheet['equity'][] = $account;
                    $balanceSheet['totals']['equity'] += $account['balance'];
                }
            }

            $balanceSheet['as_of_date'] = $asOfDate;

            Response::success($balanceSheet);
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // GET /api/v1/gl/income-statement - Generate income statement
    /**
     * @param $id
     * @param array $input
     */
    public function incomeStatement($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator
            ->required('start_date', 'กรุณาระบุวันที่เริ่มต้น')
            ->date('start_date')
            ->required('end_date', 'กรุณาระบุวันที่สิ้นสุด')
            ->date('end_date');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $stmt = $this->db->prepare("
                SELECT
                    a.code,
                    a.name,
                    a.type,
                    a.category,
                    COALESCE(SUM(l.debit), 0) - COALESCE(SUM(l.credit), 0) as balance
                FROM gl_accounts a
                LEFT JOIN gl_lines l ON a.code = l.account_code
                LEFT JOIN gl_entries e ON l.entry_id = e.id
                WHERE a.is_active = 1
                    AND a.type IN ('revenue', 'expense')
                    AND e.status = 'posted'
                    AND e.date BETWEEN ? AND ?
                GROUP BY a.code, a.name, a.type, a.category
                HAVING ABS(balance) > 0.01
                ORDER BY a.type, a.code
            ");
            $stmt->execute([$input['start_date'], $input['end_date']]);
            $accounts = $stmt->fetchAll();

            $incomeStatement = [
                'revenue' => [],
                'expenses' => [],
                'totals' => [
                    'revenue' => 0,
                    'expenses' => 0,
                    'net_income' => 0
                ]
            ];

            foreach ($accounts as $account) {
                // Revenue is credit balance (negative in our calculation)
                // Expense is debit balance (positive)
                if ($account['type'] === 'revenue') {
                    $account['amount'] = abs($account['balance']);
                    $incomeStatement['revenue'][] = $account;
                    $incomeStatement['totals']['revenue'] += $account['amount'];
                } else {
                    $account['amount'] = abs($account['balance']);
                    $incomeStatement['expenses'][] = $account;
                    $incomeStatement['totals']['expenses'] += $account['amount'];
                }
            }

            $incomeStatement['totals']['net_income'] =
                $incomeStatement['totals']['revenue'] - $incomeStatement['totals']['expenses'];

            $incomeStatement['start_date'] = $input['start_date'];
            $incomeStatement['end_date'] = $input['end_date'];

            Response::success($incomeStatement);
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }
}
