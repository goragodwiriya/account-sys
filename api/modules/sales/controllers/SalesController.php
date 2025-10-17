<?php
// modules/sales/controllers/SalesController.php
// Sales API Controller - thin wrapper around GLService for sales entries

class SalesController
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

    // GET /api/v1/sales/entries  (or /api/v1/sales/entries/{id})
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
        if (!$this->auth->hasPermission('sales')) {
            Response::forbidden();
        }

        // Reuse GLController listing logic but enforce module = 'sales'
        $page = intval($input['page'] ?? 1);
        $perPage = intval($input['per_page'] ?? 25);
        $offset = ($page - 1) * $perPage;

        $where = ['e.status != "void"', 'e.module = ?'];
        $params = ['sales'];

        if (!empty($input['date_from'])) {
            $where[] = 'e.date >= ?';
            $params[] = $input['date_from'];
        }

        if (!empty($input['date_to'])) {
            $where[] = 'e.date <= ?';
            $params[] = $input['date_to'];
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

        $countStmt = $this->db->prepare("SELECT COUNT(*) as total FROM gl_entries e WHERE $whereClause");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];

        $stmt = $this->db->prepare("SELECT e.*, u.full_name as created_by_name, p.full_name as posted_by_name FROM gl_entries e LEFT JOIN users u ON e.created_by = u.id LEFT JOIN users p ON e.posted_by = p.id WHERE $whereClause ORDER BY e.date DESC, e.id DESC LIMIT $perPage OFFSET $offset");
        $stmt->execute($params);
        $entries = $stmt->fetchAll();

        foreach ($entries as &$entry) {
            $lineStmt = $this->db->prepare("SELECT COUNT(*) as line_count, SUM(debit) as total_debit, SUM(credit) as total_credit FROM gl_lines WHERE entry_id = ?");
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
        if (!$this->auth->hasPermission('sales')) {
            Response::forbidden();
        }

        try {
            $entry = $this->glService->getEntry($id);
            if ($entry['module'] !== 'sales') {
                Response::forbidden('ไม่พบรายการขาย');
            }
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
        if (!$this->auth->hasPermission('sales')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator
            ->required('date', 'กรุณาระบุวันที่')
            ->date('date')
            ->required('description', 'กรุณาระบุรายละเอียด')
            ->required('lines', 'กรุณาระบุรายการบัญชี');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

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

        // Force module to sales
        $input['module'] = 'sales';

        try {
            $user = $this->auth->user();
            $entry = $this->glService->createEntry($input, $user['id']);
            Response::success($entry, 'บันทึกใบขายสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    /**
     * @param $id
     * @param $input
     */
    public function post($id, $input)
    {
        if (!$this->auth->hasPermission('sales')) {
            Response::forbidden();
        }

        // ensure entry belongs to sales
        $stmt = $this->db->prepare("SELECT module FROM gl_entries WHERE id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row || $row['module'] !== 'sales') {
            Response::notFound('ไม่พบรายการขาย');
        }

        try {
            $user = $this->auth->user();
            $this->glService->postEntry($id, $user['id']);
            Response::success(null, 'บันทึกรายการเรียบร้อยแล้ว');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }
}
