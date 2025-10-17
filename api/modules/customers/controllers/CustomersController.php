<?php
// modules/customers/controllers/CustomersController.php
// Simple customers API: list and get

class CustomersController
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
     * @param Database $database
     * @param Auth $auth
     */
    public function __construct(Database $database, Auth $auth)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
    }

    // GET/POST/PUT/DELETE /api/v1/customers or /api/v1/customers/{id}
    /**
     * @param $id
     * @param array $input
     */
    public function index($id = null, $input = [])
    {
        $method = $_SERVER['REQUEST_METHOD'];
        if ($method === 'GET') {
            if ($id) {
                $this->get($id);
            } else {
                $this->list($input);
            }
        } elseif ($method === 'POST') {
            $this->create($input);
        } elseif ($method === 'PUT' || $method === 'PATCH') {
            if (!$id) {
                Response::methodNotAllowed();
            }

            $this->update($id, $input);
        } elseif ($method === 'DELETE') {
            if (!$id) {
                Response::methodNotAllowed();
            }

            $this->delete($id);
        } else {
            Response::methodNotAllowed();
        }
    }

    /**
     * @param $input
     */
    private function create($input)
    {
        if (!$this->auth->hasPermission('customers')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('name', 'กรุณาระบุชื่อ')
            ->required('code', 'กรุณาระบุรหัส')
            ->required('ar_account_code', 'กรุณาระบุรหัสบัญชีลูกหนี้ (AR)');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // verify ar_account_code exists
        $acctStmt = $this->db->prepare("SELECT 1 FROM gl_accounts WHERE code = ? LIMIT 1");
        $acctStmt->execute([$input['ar_account_code']]);
        if (!$acctStmt->fetch()) {
            Response::validationError(['ar_account_code' => ['บัญชี AR ไม่ถูกต้อง']]);
        }

        try {
            $stmt = $this->db->prepare("INSERT INTO customers (code, name, tax_id, address, phone, email, contact_person, credit_limit, credit_days, ar_account_code, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())");
            $stmt->execute([
                $input['code'],
                $input['name'],
                $input['tax_id'] ?? null,
                $input['address'] ?? null,
                $input['phone'] ?? null,
                $input['email'] ?? null,
                $input['contact_person'] ?? null,
                $input['credit_limit'] ?? 0,
                $input['credit_days'] ?? null,
                $input['ar_account_code']
            ]);

            $id = $this->db->lastInsertId();
            $this->get($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    /**
     * @param $id
     * @param $input
     */
    private function update($id, $input)
    {
        if (!$this->auth->hasPermission('customers')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('name', 'กรุณาระบุชื่อ')
            ->required('code', 'กรุณาระบุรหัส')
            ->required('ar_account_code', 'กรุณาระบุรหัสบัญชีลูกหนี้ (AR)');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // verify ar_account_code exists
        $acctStmt = $this->db->prepare("SELECT 1 FROM gl_accounts WHERE code = ? LIMIT 1");
        $acctStmt->execute([$input['ar_account_code']]);
        if (!$acctStmt->fetch()) {
            Response::validationError(['ar_account_code' => ['บัญชี AR ไม่ถูกต้อง']]);
        }

        try {
            $stmt = $this->db->prepare("UPDATE customers SET code = ?, name = ?, tax_id = ?, address = ?, phone = ?, email = ?, contact_person = ?, credit_limit = ?, credit_days = ?, ar_account_code = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([
                $input['code'],
                $input['name'],
                $input['tax_id'] ?? null,
                $input['address'] ?? null,
                $input['phone'] ?? null,
                $input['email'] ?? null,
                $input['contact_person'] ?? null,
                $input['credit_limit'] ?? 0,
                $input['credit_days'] ?? null,
                $input['ar_account_code'],
                $id
            ]);

            $this->get($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    /**
     * @param $id
     */
    private function delete($id)
    {
        if (!$this->auth->hasPermission('customers')) {
            Response::forbidden();
        }

        // soft-delete
        $stmt = $this->db->prepare("UPDATE customers SET is_active = 0, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'ลบลูกค้าสำเร็จ');
    }

    private function list($input)
    {
        $page = intval($input['page'] ?? 1);
        $perPage = intval($input['per_page'] ?? 50);
        $offset = ($page - 1) * $perPage;

        $stmt = $this->db->prepare("SELECT id, code, name, tax_id, phone, email, contact_person, credit_limit, credit_days, ar_account_code FROM customers WHERE is_active = 1 ORDER BY name LIMIT ? OFFSET ?");
        $stmt->bindValue(1, $perPage, PDO::PARAM_INT);
        $stmt->bindValue(2, $offset, PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll();

        Response::success(['customers' => $rows, 'pagination' => ['current_page' => $page, 'per_page' => $perPage]]);
    }

    /**
     * @param $id
     */
    private function get($id)
    {
        $stmt = $this->db->prepare("SELECT id, code, name, tax_id, address, phone, email, contact_person, credit_limit, credit_days, ar_account_code, is_active FROM customers WHERE id = ? LIMIT 1");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::notFound('Customer not found');
        }
        Response::success($row);
    }
}
