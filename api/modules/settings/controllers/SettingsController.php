<?php
// modules/settings/controllers/SettingsController.php
// System settings management

class SettingsController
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

    // GET /api/v1/settings
    public function index($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            if ($id) {
                $this->getSetting($id);
            } else {
                $this->listSettings($input);
            }
        } elseif ($method === 'POST') {
            $this->createSetting($input);
        } elseif ($method === 'PUT' || $method === 'PATCH') {
            if (!$id) {
                Response::methodNotAllowed();
            }
            $this->updateSetting($id, $input);
        } elseif ($method === 'DELETE') {
            if (!$id) {
                Response::methodNotAllowed();
            }
            $this->deleteSetting($id);
        }
    }

    private function listSettings($input)
    {
        $stmt = $this->db->prepare("
            SELECT s.*, u.full_name as updated_by_name
            FROM system_settings s
            LEFT JOIN users u ON s.updated_by = u.id
            ORDER BY s.setting_key
        ");
        $stmt->execute();
        $settings = $stmt->fetchAll();

        // Convert to key-value format for easier frontend use
        $settingsMap = [];
        foreach ($settings as $setting) {
            $settingsMap[$setting['setting_key']] = [
                'id' => $setting['id'],
                'value' => $setting['setting_value'],
                'description' => $setting['description'],
                'updated_by_name' => $setting['updated_by_name'],
                'updated_at' => $setting['updated_at']
            ];
        }

        Response::success([
            'settings' => $settings,
            'settings_map' => $settingsMap
        ]);
    }

    private function getSetting($id)
    {
        $stmt = $this->db->prepare("
            SELECT s.*, u.full_name as updated_by_name
            FROM system_settings s
            LEFT JOIN users u ON s.updated_by = u.id
            WHERE s.id = ?
        ");
        $stmt->execute([$id]);
        $setting = $stmt->fetch();

        if (!$setting) {
            Response::notFound('ไม่พบการตั้งค่า');
        }

        Response::success($setting);
    }

    private function createSetting($input)
    {
        $validator = new Validator($input);
        $validator->required('setting_key', 'กรุณาระบุ key')
            ->required('setting_value', 'กรุณาระบุค่า');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check if key already exists
        $checkStmt = $this->db->prepare("SELECT id FROM system_settings WHERE setting_key = ?");
        $checkStmt->execute([$input['setting_key']]);
        if ($checkStmt->fetch()) {
            Response::validationError(['setting_key' => ['Key นี้มีอยู่แล้ว']]);
        }

        try {
            $user = $this->auth->user();
            $stmt = $this->db->prepare("
                INSERT INTO system_settings (setting_key, setting_value, description, updated_by)
                VALUES (?, ?, ?, ?)
            ");
            $stmt->execute([
                $input['setting_key'],
                $input['setting_value'],
                $input['description'] ?? null,
                $user['id']
            ]);

            $id = $this->db->lastInsertId();
            $this->audit->log($user['id'], 'create', 'settings', $id, 'system_settings', $input);

            $this->getSetting($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    private function updateSetting($id, $input)
    {
        $validator = new Validator($input);
        $validator->required('setting_value', 'กรุณาระบุค่า');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $user = $this->auth->user();

            // Get old value for audit
            $oldStmt = $this->db->prepare("SELECT * FROM system_settings WHERE id = ?");
            $oldStmt->execute([$id]);
            $oldSetting = $oldStmt->fetch();

            if (!$oldSetting) {
                Response::notFound('ไม่พบการตั้งค่า');
            }

            $stmt = $this->db->prepare("
                UPDATE system_settings
                SET setting_value = ?, description = ?, updated_by = ?, updated_at = NOW()
                WHERE id = ?
            ");
            $stmt->execute([
                $input['setting_value'],
                $input['description'] ?? $oldSetting['description'],
                $user['id'],
                $id
            ]);

            $this->audit->log($user['id'], 'update', 'settings', $id, 'system_settings', [
                'old' => $oldSetting,
                'new' => $input
            ]);

            $this->getSetting($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    private function deleteSetting($id)
    {
        try {
            $user = $this->auth->user();

            // Get setting for audit
            $stmt = $this->db->prepare("SELECT * FROM system_settings WHERE id = ?");
            $stmt->execute([$id]);
            $setting = $stmt->fetch();

            if (!$setting) {
                Response::notFound('ไม่พบการตั้งค่า');
            }

            $deleteStmt = $this->db->prepare("DELETE FROM system_settings WHERE id = ?");
            $deleteStmt->execute([$id]);

            $this->audit->log($user['id'], 'delete', 'settings', $id, 'system_settings', $setting);

            Response::success(null, 'ลบการตั้งค่าเรียบร้อย');
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    // GET /api/v1/settings/by-key/{key}
    public function byKey($id = null, $input = [])
    {
        if (!$this->auth->check()) {
            Response::unauthorized();
        }

        if (!$id) {
            Response::error('กรุณาระบุ setting key', 400);
        }

        $stmt = $this->db->prepare("SELECT * FROM system_settings WHERE setting_key = ?");
        $stmt->execute([$id]);
        $setting = $stmt->fetch();

        if (!$setting) {
            Response::notFound('ไม่พบการตั้งค่า');
        }

        Response::success($setting);
    }

    // POST /api/v1/settings/bulk-update
    public function bulkUpdate($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('admin')) {
            Response::forbidden();
        }

        if (!isset($input['settings']) || !is_array($input['settings'])) {
            Response::validationError(['settings' => ['กรุณาระบุการตั้งค่า']]);
        }

        $this->db->beginTransaction();

        try {
            $user = $this->auth->user();

            foreach ($input['settings'] as $key => $value) {
                // Check if setting exists
                $checkStmt = $this->db->prepare("SELECT id FROM system_settings WHERE setting_key = ?");
                $checkStmt->execute([$key]);
                $existing = $checkStmt->fetch();

                if ($existing) {
                    // Update
                    $updateStmt = $this->db->prepare("
                        UPDATE system_settings
                        SET setting_value = ?, updated_by = ?, updated_at = NOW()
                        WHERE setting_key = ?
                    ");
                    $updateStmt->execute([$value, $user['id'], $key]);
                } else {
                    // Insert
                    $insertStmt = $this->db->prepare("
                        INSERT INTO system_settings (setting_key, setting_value, updated_by)
                        VALUES (?, ?, ?)
                    ");
                    $insertStmt->execute([$key, $value, $user['id']]);
                }
            }

            $this->audit->log($user['id'], 'bulk_update', 'settings', null, 'system_settings', $input);

            $this->db->commit();

            Response::success(null, 'อัปเดตการตั้งค่าเรียบร้อย');
        } catch (Exception $e) {
            $this->db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }
}
