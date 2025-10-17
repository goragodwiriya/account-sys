<?php
// modules/export/controllers/ExportController.php
// Export reports to CSV, Excel, PDF

class ExportController
{
    private $db;
    private $auth;

    public function __construct(Database $database, Auth $auth)
    {
        $this->db = $database->connect();
        $this->auth = $auth;
    }

    // GET /api/v1/export/trial-balance?format=csv&start_date=...&end_date=...
    public function trialBalance($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $format = $input['format'] ?? 'csv';
        $startDate = $input['start_date'] ?? null;
        $endDate = $input['end_date'] ?? null;

        if (!$startDate || !$endDate) {
            Response::validationError(['date' => ['กรุณาระบุวันที่']]);
        }

        // Get trial balance data
        $stmt = $this->db->prepare("
            SELECT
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
            ORDER BY a.code
        ");
        $stmt->execute([$startDate, $endDate]);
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

        if ($format === 'csv') {
            $this->exportCSV('งบทดลอง_' . $startDate . '_' . $endDate, $accounts, [
                'code' => 'รหัสบัญชี',
                'name' => 'ชื่อบัญชี',
                'debit_balance' => 'เดบิต',
                'credit_balance' => 'เครดิต'
            ], $totals);
        } elseif ($format === 'excel') {
            $this->exportExcel('งบทดลอง_' . $startDate . '_' . $endDate, $accounts, [
                'code' => 'รหัสบัญชี',
                'name' => 'ชื่อบัญชี',
                'debit_balance' => 'เดบิต',
                'credit_balance' => 'เครดิต'
            ], $totals);
        } else {
            Response::error('รูปแบบไม่รองรับ', 400);
        }
    }

    // GET /api/v1/export/gl-entries?format=csv&date_from=...&date_to=...
    public function glEntries($id = null, $input = [])
    {
        if (!$this->auth->hasPermission('reports')) {
            Response::forbidden();
        }

        $format = $input['format'] ?? 'csv';
        $dateFrom = $input['date_from'] ?? null;
        $dateTo = $input['date_to'] ?? null;

        if (!$dateFrom || !$dateTo) {
            Response::validationError(['date' => ['กรุณาระบุวันที่']]);
        }

        // Get GL entries
        $stmt = $this->db->prepare("
            SELECT
                e.entry_no,
                e.date,
                e.module,
                e.document_no,
                e.description,
                l.account_code,
                a.name as account_name,
                l.debit,
                l.credit,
                l.memo,
                e.status
            FROM gl_entries e
            JOIN gl_lines l ON e.id = l.entry_id
            JOIN gl_accounts a ON l.account_code = a.code
            WHERE e.date BETWEEN ? AND ?
            AND e.status != 'void'
            ORDER BY e.date, e.entry_no, l.id
        ");
        $stmt->execute([$dateFrom, $dateTo]);
        $entries = $stmt->fetchAll();

        if ($format === 'csv') {
            $this->exportCSV('รายการบัญชี_' . $dateFrom . '_' . $dateTo, $entries, [
                'entry_no' => 'เลขที่รายการ',
                'date' => 'วันที่',
                'account_code' => 'รหัสบัญชี',
                'account_name' => 'ชื่อบัญชี',
                'debit' => 'เดบิต',
                'credit' => 'เครดิต',
                'description' => 'รายละเอียด',
                'status' => 'สถานะ'
            ]);
        } elseif ($format === 'excel') {
            $this->exportExcel('รายการบัญชี_' . $dateFrom . '_' . $dateTo, $entries, [
                'entry_no' => 'เลขที่รายการ',
                'date' => 'วันที่',
                'account_code' => 'รหัสบัญชี',
                'account_name' => 'ชื่อบัญชี',
                'debit' => 'เดบิต',
                'credit' => 'เครดิต',
                'description' => 'รายละเอียด',
                'status' => 'สถานะ'
            ]);
        } else {
            Response::error('รูปแบบไม่รองรับ', 400);
        }
    }

    private function exportCSV($filename, $data, $headers, $totals = null)
    {
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $filename . '.csv"');
        header('Pragma: no-cache');
        header('Expires: 0');

        // Add BOM for Excel UTF-8 support
        echo "\xEF\xBB\xBF";

        $output = fopen('php://output', 'w');

        // Write headers
        fputcsv($output, array_values($headers));

        // Write data
        foreach ($data as $row) {
            $csvRow = [];
            foreach (array_keys($headers) as $key) {
                $csvRow[] = $row[$key] ?? '';
            }
            fputcsv($output, $csvRow);
        }

        // Write totals if provided
        if ($totals) {
            $totalRow = array_fill(0, count($headers) - 2, '');
            $totalRow[] = 'รวม';
            $totalRow[] = number_format($totals['debit'], 2);
            $totalRow[] = number_format($totals['credit'], 2);
            fputcsv($output, $totalRow);
        }

        fclose($output);
        exit;
    }

    private function exportExcel($filename, $data, $headers, $totals = null)
    {
        // Simple Excel XML format (SpreadsheetML)
        header('Content-Type: application/vnd.ms-excel; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $filename . '.xls"');
        header('Pragma: no-cache');
        header('Expires: 0');

        echo '<?xml version="1.0" encoding="UTF-8"?>';
        echo '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
        echo 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
        echo '<Worksheet ss:Name="Sheet1"><Table>';

        // Headers
        echo '<Row>';
        foreach ($headers as $header) {
            echo '<Cell><Data ss:Type="String">' . htmlspecialchars($header) . '</Data></Cell>';
        }
        echo '</Row>';

        // Data
        foreach ($data as $row) {
            echo '<Row>';
            foreach (array_keys($headers) as $key) {
                $value = $row[$key] ?? '';
                $type = is_numeric($value) ? 'Number' : 'String';
                echo '<Cell><Data ss:Type="' . $type . '">' . htmlspecialchars($value) . '</Data></Cell>';
            }
            echo '</Row>';
        }

        // Totals
        if ($totals) {
            echo '<Row>';
            for ($i = 0; $i < count($headers) - 2; $i++) {
                echo '<Cell><Data ss:Type="String"></Data></Cell>';
            }
            echo '<Cell><Data ss:Type="String">รวม</Data></Cell>';
            echo '<Cell><Data ss:Type="Number">' . $totals['debit'] . '</Data></Cell>';
            echo '<Cell><Data ss:Type="Number">' . $totals['credit'] . '</Data></Cell>';
            echo '</Row>';
        }

        echo '</Table></Worksheet></Workbook>';
        exit;
    }
}
