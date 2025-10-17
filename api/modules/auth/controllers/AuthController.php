<?php
// modules/auth/controllers/AuthController.php
// Authentication API Controller

class AuthController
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

    // POST /api/v1/auth/login
    /**
     * @param $id
     * @param array $input
     */
    public function login($id = null, $input = [])
    {
        $validator = new Validator($input);
        $validator
            ->required('username', 'กรุณากรอกชื่อผู้ใช้')
            ->required('password', 'กรุณากรอกรหัสผ่าน');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $result = $this->auth->login($input['username'], $input['password']);

            if (!$result) {
                Response::error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);
            }

            Response::success($result, 'เข้าสู่ระบบสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }

    // POST /api/v1/auth/logout
    /**
     * @param $id
     * @param array $input
     */
    public function logout($id = null, $input = [])
    {
        $headers = getallheaders();
        $token = str_replace('Bearer ', '', $headers['Authorization'] ?? '');

        if ($token) {
            $this->auth->logout($token);
        }

        Response::success(null, 'ออกจากระบบสำเร็จ');
    }

    // GET /api/v1/auth/me
    /**
     * @param $id
     * @param array $input
     */
    public function me($id = null, $input = [])
    {
        $user = $this->auth->user();

        if (!$user) {
            Response::unauthorized();
        }

        unset($user['password_hash']);
        unset($user['csrf_token']);

        Response::success($user);
    }

    // POST /api/v1/auth/change-password
    /**
     * @param $id
     * @param array $input
     */
    public function changePassword($id = null, $input = [])
    {
        $validator = new Validator($input);
        $validator
            ->required('current_password', 'กรุณากรอกรหัสผ่านปัจจุบัน')
            ->required('new_password', 'กรุณากรอกรหัสผ่านใหม่')
            ->min('new_password', 8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
            ->required('confirm_password', 'กรุณายืนยันรหัสผ่านใหม่');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        if ($input['new_password'] !== $input['confirm_password']) {
            Response::validationError(['confirm_password' => ['รหัสผ่านไม่ตรงกัน']]);
        }

        $user = $this->auth->user();

        try {
            // Verify current password
            $stmt = $this->db->prepare("SELECT password_hash FROM users WHERE id = ?");
            $stmt->execute([$user['id']]);
            $userData = $stmt->fetch();

            if (!password_verify($input['current_password'], $userData['password_hash'])) {
                Response::error('รหัสผ่านปัจจุบันไม่ถูกต้อง', 400);
            }

            // Update password
            $newHash = password_hash($input['new_password'], PASSWORD_DEFAULT);
            $updateStmt = $this->db->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
            $updateStmt->execute([$newHash, $user['id']]);

            Response::success(null, 'เปลี่ยนรหัสผ่านสำเร็จ');
        } catch (Exception $e) {
            Response::error($e->getMessage());
        }
    }
}
