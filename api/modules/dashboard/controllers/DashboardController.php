<?php
// modules/dashboard/controllers/DashboardController.php
// Dashboard statistics and summary

class DashboardController
{
    private $db;
    private $auth;

    public function __construct(Database $database, Auth $auth)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
    }

    // GET /api/v1/dashboard/stats
    public function stats($id = null, $input = [])
    {
        if (!$this->auth->check()) {
            Response::unauthorized();
        }

        try {
            $today = date('Y-m-d');
            $firstDayOfMonth = date('Y-m-01');
            $firstDayOfYear = date('Y-01-01');

            // Get counts
            $stats = [];

            // GL entries count
            $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM gl_entries WHERE status != 'void'");
            $stmt->execute();
            $stats['gl_entries_total'] = $stmt->fetch()['count'];

            // Sales this month
            $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM gl_entries WHERE module = 'sales' AND date >= ? AND status != 'void'");
            $stmt->execute([$firstDayOfMonth]);
            $stats['sales_this_month'] = $stmt->fetch()['count'];

            // Purchase this month
            $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM gl_entries WHERE module = 'purchase' AND date >= ? AND status != 'void'");
            $stmt->execute([$firstDayOfMonth]);
            $stats['purchase_this_month'] = $stmt->fetch()['count'];

            // Inventory items
            $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM inventory_items WHERE is_active = 1");
            $stmt->execute();
            $stats['inventory_items'] = $stmt->fetch()['count'];

            // Financial summary (this month)
            $stmt = $this->db->prepare("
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
            $stmt->execute([$firstDayOfMonth, $today]);
            $financial = $stmt->fetch();

            $stats['revenue_this_month'] = $financial['revenue'];
            $stats['expense_this_month'] = $financial['expense'];
            $stats['net_income_this_month'] = $financial['revenue'] - $financial['expense'];

            // Account type distribution
            $stmt = $this->db->prepare("
                SELECT type, COUNT(*) as count
                FROM gl_accounts
                WHERE is_active = 1
                GROUP BY type
            ");
            $stmt->execute();
            $accountTypes = $stmt->fetchAll();
            $stats['account_types'] = $accountTypes;

            Response::success($stats);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    // GET /api/v1/dashboard/monthly-trend?months=6
    public function monthlyTrend($id = null, $input = [])
    {
        if (!$this->auth->check()) {
            Response::unauthorized();
        }

        $months = intval($input['months'] ?? 6);
        if ($months < 1 || $months > 12) {
            $months = 6;
        }

        try {
            $data = [];

            for ($i = $months - 1; $i >= 0; $i--) {
                $date = new DateTime();
                $date->modify("-{$i} months");
                $startDate = $date->format('Y-m-01');
                $endDate = $date->format('Y-m-t');

                $stmt = $this->db->prepare("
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
                $stmt->execute([$startDate, $endDate]);
                $result = $stmt->fetch();

                $data[] = [
                    'month' => $date->format('M y'),
                    'month_th' => $this->getThaiMonth($date->format('n')) . ' ' . ($date->format('Y') + 543),
                    'revenue' => $result['revenue'],
                    'expense' => $result['expense'],
                    'net_income' => $result['revenue'] - $result['expense']
                ];
            }

            Response::success(['trend' => $data]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }

    private function getThaiMonth($month)
    {
        $months = [
            1 => 'ม.ค.', 2 => 'ก.พ.', 3 => 'มี.ค.', 4 => 'เม.ย.',
            5 => 'พ.ค.', 6 => 'มิ.ย.', 7 => 'ก.ค.', 8 => 'ส.ค.',
            9 => 'ก.ย.', 10 => 'ต.ค.', 11 => 'พ.ย.', 12 => 'ธ.ค.'
        ];
        return $months[intval($month)] ?? '';
    }

    // GET /api/v1/dashboard/recent-activities?limit=10
    public function recentActivities($id = null, $input = [])
    {
        if (!$this->auth->check()) {
            Response::unauthorized();
        }

        $limit = intval($input['limit'] ?? 10);
        if ($limit < 1 || $limit > 50) {
            $limit = 10;
        }

        try {
            $stmt = $this->db->prepare("
                SELECT
                    e.*,
                    u.full_name as created_by_name,
                    (SELECT SUM(debit) FROM gl_lines WHERE entry_id = e.id) as total_debit,
                    (SELECT SUM(credit) FROM gl_lines WHERE entry_id = e.id) as total_credit
                FROM gl_entries e
                LEFT JOIN users u ON e.created_by = u.id
                WHERE e.status != 'void'
                ORDER BY e.created_at DESC
                LIMIT ?
            ");
            $stmt->bindValue(1, $limit, PDO::PARAM_INT);
            $stmt->execute();
            $activities = $stmt->fetchAll();

            Response::success(['activities' => $activities]);
        } catch (Exception $e) {
            Response::error($e->getMessage(), 500);
        }
    }
}
