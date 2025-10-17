<?php
// modules/inventory/controllers/InventoryController.php
// Inventory management with COGS posting

class InventoryController
{
    private $db;
    private $auth;
    private $audit;
    private $glService;

    public function __construct(Database $database, Auth $auth, AuditLog $audit)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
        $this->audit = $audit;
        $this->glService = new GLService($database, $audit);
    }

    // GET/POST /api/v1/inventory/items
    public function items($id = null, $input = [])
    {
        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            if ($id) {
                $this->getItem($id);
            } else {
                $this->listItems($input);
            }
        } elseif ($method === 'POST') {
            $this->createItem($input);
        } elseif ($method === 'PUT' || $method === 'PATCH') {
            if (!$id) Response::methodNotAllowed();
            $this->updateItem($id, $input);
        } elseif ($method === 'DELETE') {
            if (!$id) Response::methodNotAllowed();
            $this->deleteItem($id);
        }
    }

    private function listItems($input)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $page = intval($input['page'] ?? 1);
        $perPage = intval($input['per_page'] ?? 50);
        $offset = ($page - 1) * $perPage;

        $where = ['is_active = 1'];
        $params = [];

        if (!empty($input['search'])) {
            $where[] = '(code LIKE ? OR name LIKE ?)';
            $search = '%' . $input['search'] . '%';
            $params[] = $search;
            $params[] = $search;
        }

        $whereClause = implode(' AND ', $where);

        $stmt = $this->db->prepare("SELECT * FROM inventory_items WHERE $whereClause ORDER BY code LIMIT ? OFFSET ?");
        foreach ($params as $i => $param) {
            $stmt->bindValue($i + 1, $param);
        }
        $stmt->bindValue(count($params) + 1, $perPage, PDO::PARAM_INT);
        $stmt->bindValue(count($params) + 2, $offset, PDO::PARAM_INT);
        $stmt->execute();
        $items = $stmt->fetchAll();

        // Get current stock for each item
        foreach ($items as &$item) {
            $stockStmt = $this->db->prepare("
                SELECT
                    SUM(CASE WHEN type = 'in' THEN quantity WHEN type = 'out' THEN -quantity ELSE 0 END) as stock,
                    AVG(unit_cost) as avg_cost
                FROM inventory_movements
                WHERE item_id = ?
            ");
            $stockStmt->execute([$item['id']]);
            $stock = $stockStmt->fetch();
            $item['current_stock'] = $stock['stock'] ?? 0;
            $item['avg_cost'] = $stock['avg_cost'] ?? 0;
        }

        Response::success(['items' => $items]);
    }

    private function getItem($id)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("SELECT * FROM inventory_items WHERE id = ?");
        $stmt->execute([$id]);
        $item = $stmt->fetch();

        if (!$item) {
            Response::notFound('ไม่พบสินค้า');
        }

        // Get stock
        $stockStmt = $this->db->prepare("
            SELECT
                SUM(CASE WHEN type = 'in' THEN quantity WHEN type = 'out' THEN -quantity ELSE 0 END) as stock
            FROM inventory_movements
            WHERE item_id = ?
        ");
        $stockStmt->execute([$id]);
        $stock = $stockStmt->fetch();
        $item['current_stock'] = $stock['stock'] ?? 0;

        Response::success($item);
    }

    private function createItem($input)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('code', 'กรุณาระบุรหัสสินค้า')
            ->required('name', 'กรุณาระบุชื่อสินค้า')
            ->required('unit', 'กรุณาระบุหน่วย')
            ->required('inventory_account_code', 'กรุณาระบุบัญชีสินค้าคงเหลือ')
            ->required('cogs_account_code', 'กรุณาระบุบัญชีต้นทุนขาย');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $stmt = $this->db->prepare("
                INSERT INTO inventory_items (code, name, description, unit, category, cost_method, inventory_account_code, cogs_account_code, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            ");
            $stmt->execute([
                $input['code'],
                $input['name'],
                $input['description'] ?? null,
                $input['unit'],
                $input['category'] ?? null,
                $input['cost_method'] ?? 'average',
                $input['inventory_account_code'],
                $input['cogs_account_code']
            ]);

            $id = $this->db->lastInsertId();
            $this->getItem($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    private function updateItem($id, $input)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('name', 'กรุณาระบุชื่อสินค้า')
            ->required('unit', 'กรุณาระบุหน่วย');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        try {
            $stmt = $this->db->prepare("
                UPDATE inventory_items
                SET name = ?, description = ?, unit = ?, category = ?, cost_method = ?, updated_at = NOW()
                WHERE id = ?
            ");
            $stmt->execute([
                $input['name'],
                $input['description'] ?? null,
                $input['unit'],
                $input['category'] ?? null,
                $input['cost_method'] ?? 'average',
                $id
            ]);

            $this->getItem($id);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    private function deleteItem($id)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("UPDATE inventory_items SET is_active = 0, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'ลบสินค้าเรียบร้อย');
    }

    // GET/POST /api/v1/inventory/movements
    public function movements($id = null, $input = [])
    {
        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            if ($id) {
                $this->getMovement($id);
            } else {
                $this->listMovements($input);
            }
        } elseif ($method === 'POST') {
            $this->createMovement($input);
        }
    }

    private function listMovements($input)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $page = intval($input['page'] ?? 1);
        $perPage = intval($input['per_page'] ?? 50);
        $offset = ($page - 1) * $perPage;

        $where = ['1=1'];
        $params = [];

        if (!empty($input['item_id'])) {
            $where[] = 'm.item_id = ?';
            $params[] = $input['item_id'];
        }

        if (!empty($input['date_from'])) {
            $where[] = 'm.movement_date >= ?';
            $params[] = $input['date_from'];
        }

        if (!empty($input['date_to'])) {
            $where[] = 'm.movement_date <= ?';
            $params[] = $input['date_to'];
        }

        $whereClause = implode(' AND ', $where);

        $stmt = $this->db->prepare("
            SELECT m.*, i.code as item_code, i.name as item_name, u.full_name as created_by_name
            FROM inventory_movements m
            JOIN inventory_items i ON m.item_id = i.id
            LEFT JOIN users u ON m.created_by = u.id
            WHERE $whereClause
            ORDER BY m.movement_date DESC, m.id DESC
            LIMIT ? OFFSET ?
        ");
        foreach ($params as $i => $param) {
            $stmt->bindValue($i + 1, $param);
        }
        $stmt->bindValue(count($params) + 1, $perPage, PDO::PARAM_INT);
        $stmt->bindValue(count($params) + 2, $offset, PDO::PARAM_INT);
        $stmt->execute();
        $movements = $stmt->fetchAll();

        Response::success(['movements' => $movements]);
    }

    private function getMovement($id)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("
            SELECT m.*, i.code as item_code, i.name as item_name
            FROM inventory_movements m
            JOIN inventory_items i ON m.item_id = i.id
            WHERE m.id = ?
        ");
        $stmt->execute([$id]);
        $movement = $stmt->fetch();

        if (!$movement) {
            Response::notFound('ไม่พบรายการเคลื่อนไหว');
        }

        Response::success($movement);
    }

    private function createMovement($input)
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $validator = new Validator($input);
        $validator->required('item_id', 'กรุณาระบุสินค้า')
            ->required('type', 'กรุณาระบุประเภท')
            ->required('quantity', 'กรุณาระบุจำนวน')
            ->required('movement_date', 'กรุณาระบุวันที่')
            ->date('movement_date');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        $this->db->beginTransaction();

        try {
            $user = $this->auth->user();

            // Get item details
            $itemStmt = $this->db->prepare("SELECT * FROM inventory_items WHERE id = ?");
            $itemStmt->execute([$input['item_id']]);
            $item = $itemStmt->fetch();

            if (!$item) {
                throw new Exception('ไม่พบสินค้า');
            }

            // Generate movement number
            $movementNo = $this->generateMovementNo($input['type']);

            $unitCost = floatval($input['unit_cost'] ?? 0);
            $quantity = floatval($input['quantity']);
            $totalCost = $unitCost * $quantity;

            // Insert movement
            $stmt = $this->db->prepare("
                INSERT INTO inventory_movements (movement_no, movement_date, item_id, type, quantity, unit_cost, total_cost, reference_module, reference_id, notes, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $movementNo,
                $input['movement_date'],
                $input['item_id'],
                $input['type'],
                $quantity,
                $unitCost,
                $totalCost,
                $input['reference_module'] ?? null,
                $input['reference_id'] ?? null,
                $input['notes'] ?? null,
                $user['id']
            ]);

            $movementId = $this->db->lastInsertId();

            // Create GL entry if cost is provided
            if ($unitCost > 0 && $input['type'] !== 'adjust') {
                $glData = [
                    'date' => $input['movement_date'],
                    'module' => 'inventory',
                    'document_no' => $movementNo,
                    'description' => $this->getMovementDescription($input['type'], $item['name']),
                    'lines' => []
                ];

                if ($input['type'] === 'in') {
                    // Debit: Inventory, Credit: AP or Cash
                    $glData['lines'][] = [
                        'account_code' => $item['inventory_account_code'],
                        'debit' => $totalCost,
                        'credit' => 0,
                        'memo' => 'รับสินค้าเข้า'
                    ];
                    $glData['lines'][] = [
                        'account_code' => $input['contra_account'] ?? '2010', // Default AP
                        'debit' => 0,
                        'credit' => $totalCost,
                        'memo' => 'เจ้าหนี้/เงินสด'
                    ];
                } elseif ($input['type'] === 'out') {
                    // Debit: COGS, Credit: Inventory
                    $glData['lines'][] = [
                        'account_code' => $item['cogs_account_code'],
                        'debit' => $totalCost,
                        'credit' => 0,
                        'memo' => 'ต้นทุนขาย'
                    ];
                    $glData['lines'][] = [
                        'account_code' => $item['inventory_account_code'],
                        'debit' => 0,
                        'credit' => $totalCost,
                        'memo' => 'ตัดสต็อก'
                    ];
                }

                if (count($glData['lines']) > 0) {
                    $glEntry = $this->glService->createEntry($glData, $user['id']);

                    // Update movement with GL entry ID
                    $updateStmt = $this->db->prepare("UPDATE inventory_movements SET gl_entry_id = ? WHERE id = ?");
                    $updateStmt->execute([$glEntry['id'], $movementId]);

                    // Auto-post GL entry
                    $this->glService->postEntry($glEntry['id'], $user['id']);
                }
            }

            $this->audit->log($user['id'], 'create', 'inventory', $movementId, 'inventory_movements', $input);

            $this->db->commit();

            $this->getMovement($movementId);
        } catch (Exception $e) {
            $this->db->rollBack();
            Response::error($e->getMessage(), 500);
        }
    }

    private function generateMovementNo($type)
    {
        $prefix = strtoupper(substr($type, 0, 2));
        $year = date('Y');

        $stmt = $this->db->prepare("
            SELECT movement_no FROM inventory_movements
            WHERE movement_no LIKE ?
            ORDER BY id DESC LIMIT 1
        ");
        $stmt->execute(["{$prefix}-{$year}-%"]);
        $last = $stmt->fetch();

        if ($last) {
            preg_match('/(\d+)$/', $last['movement_no'], $matches);
            $number = intval($matches[1] ?? 0) + 1;
        } else {
            $number = 1;
        }

        return sprintf("%s-%s-%04d", $prefix, $year, $number);
    }

    private function getMovementDescription($type, $itemName)
    {
        $descriptions = [
            'in' => 'รับสินค้าเข้า: ' . $itemName,
            'out' => 'เบิกสินค้าออก: ' . $itemName,
            'adjust' => 'ปรับปรุงสต็อก: ' . $itemName
        ];

        return $descriptions[$type] ?? 'เคลื่อนไหวสินค้า: ' . $itemName;
    }

    // GET /api/v1/inventory/stock-report
    public function stockReport($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('inventory')) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("
            SELECT
                i.id,
                i.code,
                i.name,
                i.unit,
                i.category,
                COALESCE(SUM(CASE WHEN m.type = 'in' THEN m.quantity WHEN m.type = 'out' THEN -m.quantity ELSE 0 END), 0) as stock,
                COALESCE(AVG(CASE WHEN m.type = 'in' THEN m.unit_cost END), 0) as avg_cost
            FROM inventory_items i
            LEFT JOIN inventory_movements m ON i.id = m.item_id
            WHERE i.is_active = 1
            GROUP BY i.id, i.code, i.name, i.unit, i.category
            ORDER BY i.code
        ");
        $stmt->execute();
        $items = $stmt->fetchAll();

        foreach ($items as &$item) {
            $item['stock_value'] = $item['stock'] * $item['avg_cost'];
        }

        Response::success(['items' => $items]);
    }
}
