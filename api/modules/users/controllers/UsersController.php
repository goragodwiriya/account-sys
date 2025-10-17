<?php
// modules/users/controllers/UsersController.php
// Minimal users API: list and get

class UsersController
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

    // GET/POST/PUT/DELETE /api/v1/users or /api/v1/users/{id}
    /**
     * @param $id
     * @param array $input
     */
    public function index($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('users')) {
            Response::forbidden();
        }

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

    private function list($input)
    {
        $stmt = $this->db->prepare("SELECT u.id, u.username, u.email, u.full_name, u.role_id, u.is_active, u.created_at, r.name_th as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id ORDER BY u.username");
        $stmt->execute();
        $rows = $stmt->fetchAll();
        Response::success(['users' => $rows]);
    }

    /**
     * @param $id
     */
    private function get($id)
    {
        $stmt = $this->db->prepare("SELECT u.id, u.username, u.email, u.full_name, u.role_id, u.is_active, u.created_at, r.name_th as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.id = ? LIMIT 1");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::notFound('ไม่พบผู้ใช้งาน');
        }

        Response::success($row);
    }

    /**
     * @param $input
     */
    private function create($input)
    {
        $validator = new Validator($input);
        $validator->required('username', 'กรุณาระบุชื่อผู้ใช้')
            ->min('username', 3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
            ->required('password', 'กรุณาระบุรหัสผ่าน')
            ->min('password', 6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
            ->required('email', 'กรุณาระบุอีเมล')
            ->email('email')
            ->required('full_name', 'กรุณาระบุชื่อ-นามสกุล')
            ->required('role_id', 'กรุณาระบุบทบาท');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check if username exists
        $checkStmt = $this->db->prepare("SELECT id FROM users WHERE username = ? LIMIT 1");
        $checkStmt->execute([$input['username']]);
        if ($checkStmt->fetch()) {
            Response::validationError(['username' => ['ชื่อผู้ใช้นี้มีอยู่แล้ว']]);
        }

        // Check if email exists
        $checkStmt = $this->db->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");
        $checkStmt->execute([$input['email']]);
        if ($checkStmt->fetch()) {
            Response::validationError(['email' => ['อีเมลนี้มีอยู่แล้ว']]);
        }

        try {
            $passwordHash = password_hash($input['password'], PASSWORD_DEFAULT);
            $stmt = $this->db->prepare("INSERT INTO users (username, password_hash, email, full_name, role_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())");
            $stmt->execute([
                $input['username'],
                $passwordHash,
                $input['email'],
                $input['full_name'],
                $input['role_id'],
                $input['is_active'] ?? 1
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
        $validator = new Validator($input);
        $validator->required('username', 'กรุณาระบุชื่อผู้ใช้')
            ->min('username', 3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
            ->required('email', 'กรุณาระบุอีเมล')
            ->email('email')
            ->required('full_name', 'กรุณาระบุชื่อ-นามสกุล')
            ->required('role_id', 'กรุณาระบุบทบาท');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check if username exists (excluding current user)
        $checkStmt = $this->db->prepare("SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1");
        $checkStmt->execute([$input['username'], $id]);
        if ($checkStmt->fetch()) {
            Response::validationError(['username' => ['ชื่อผู้ใช้นี้มีอยู่แล้ว']]);
        }

        // Check if email exists (excluding current user)
        $checkStmt = $this->db->prepare("SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1");
        $checkStmt->execute([$input['email'], $id]);
        if ($checkStmt->fetch()) {
            Response::validationError(['email' => ['อีเมลนี้มีอยู่แล้ว']]);
        }

        try {
            // Update password only if provided
            if (!empty($input['password'])) {
                $passwordHash = password_hash($input['password'], PASSWORD_DEFAULT);
                $stmt = $this->db->prepare("UPDATE users SET username = ?, password_hash = ?, email = ?, full_name = ?, role_id = ?, is_active = ?, updated_at = NOW() WHERE id = ?");
                $stmt->execute([
                    $input['username'],
                    $passwordHash,
                    $input['email'],
                    $input['full_name'],
                    $input['role_id'],
                    $input['is_active'] ?? 1,
                    $id
                ]);
            } else {
                $stmt = $this->db->prepare("UPDATE users SET username = ?, email = ?, full_name = ?, role_id = ?, is_active = ?, updated_at = NOW() WHERE id = ?");
                $stmt->execute([
                    $input['username'],
                    $input['email'],
                    $input['full_name'],
                    $input['role_id'],
                    $input['is_active'] ?? 1,
                    $id
                ]);
            }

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
        // Prevent deleting yourself
        $currentUser = $this->auth->user();
        if ($currentUser['id'] == $id) {
            Response::error('ไม่สามารถลบผู้ใช้งานของตัวเองได้', 403);
        }

        // Soft delete
        $stmt = $this->db->prepare("UPDATE users SET is_active = 0, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'ลบผู้ใช้งานเรียบร้อย');
    }

    // GET /api/v1/users/roles - Get available roles
    /**
     * @param $id
     * @param array $input
     */
    public function roles($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('users')) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("SELECT id, name, name_th, description FROM roles ORDER BY id");
        $stmt->execute();
        $rows = $stmt->fetchAll();
        Response::success(['roles' => $rows]);
    }
}
