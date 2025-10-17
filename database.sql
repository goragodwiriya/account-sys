-- phpMyAdmin SQL Dump
-- version 5.2.1deb3
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Generation Time: Oct 17, 2025 at 07:27 PM
-- Server version: 10.11.13-MariaDB-0ubuntu0.24.04.1
-- PHP Version: 8.4.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `accounting`
--

-- --------------------------------------------------------

--
-- Table structure for table `accounting_periods`
--

CREATE TABLE `accounting_periods` (
  `id` int(11) NOT NULL,
  `year` int(11) NOT NULL,
  `period` int(11) NOT NULL COMMENT '1-12 for monthly periods',
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `status` enum('open','closed','locked') DEFAULT 'open',
  `closed_by` int(11) DEFAULT NULL,
  `closed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `accounting_periods`
--

INSERT INTO `accounting_periods` (`id`, `year`, `period`, `start_date`, `end_date`, `status`, `closed_by`, `closed_at`) VALUES
(1, 2025, 1, '2025-01-01', '2025-01-31', 'open', NULL, NULL),
(2, 2025, 2, '2025-02-01', '2025-02-28', 'open', NULL, NULL),
(3, 2025, 3, '2025-03-01', '2025-03-31', 'open', NULL, NULL),
(4, 2025, 4, '2025-04-01', '2025-04-30', 'open', NULL, NULL),
(5, 2025, 5, '2025-05-01', '2025-05-31', 'open', NULL, NULL),
(6, 2025, 6, '2025-06-01', '2025-06-30', 'open', NULL, NULL),
(7, 2025, 7, '2025-07-01', '2025-07-31', 'open', NULL, NULL),
(8, 2025, 8, '2025-08-01', '2025-08-31', 'open', NULL, NULL),
(9, 2025, 9, '2025-09-01', '2025-09-30', 'open', NULL, NULL),
(10, 2025, 10, '2025-10-01', '2025-10-31', 'open', NULL, NULL),
(11, 2025, 11, '2025-11-01', '2025-11-30', 'open', NULL, NULL),
(12, 2025, 12, '2025-12-01', '2025-12-31', 'open', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `ap_payments`
--

CREATE TABLE `ap_payments` (
  `id` bigint(20) NOT NULL,
  `payment_no` varchar(50) NOT NULL,
  `payment_date` date NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `payment_method` enum('cash','check','transfer') NOT NULL,
  `total_amount` decimal(15,2) NOT NULL,
  `bank_account_code` varchar(20) DEFAULT NULL,
  `reference` varchar(100) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `status` enum('draft','posted','void') DEFAULT 'draft',
  `gl_entry_id` bigint(20) DEFAULT NULL,
  `approval_status` enum('pending','approved','rejected') DEFAULT NULL,
  `approved_by` int(11) DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ap_payment_allocations`
--

CREATE TABLE `ap_payment_allocations` (
  `id` bigint(20) NOT NULL,
  `payment_id` bigint(20) NOT NULL,
  `invoice_id` bigint(20) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ar_receipts`
--

CREATE TABLE `ar_receipts` (
  `id` bigint(20) NOT NULL,
  `receipt_no` varchar(50) NOT NULL,
  `receipt_date` date NOT NULL,
  `customer_id` int(11) NOT NULL,
  `payment_method` enum('cash','check','transfer','card') NOT NULL,
  `total_amount` decimal(15,2) NOT NULL,
  `bank_account_code` varchar(20) DEFAULT NULL,
  `reference` varchar(100) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `status` enum('draft','posted','void') DEFAULT 'draft',
  `gl_entry_id` bigint(20) DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ar_receipts`
--

INSERT INTO `ar_receipts` (`id`, `receipt_no`, `receipt_date`, `customer_id`, `payment_method`, `total_amount`, `bank_account_code`, `reference`, `notes`, `status`, `gl_entry_id`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'RV-2025-001', '2025-10-15', 1, 'transfer', 107000.00, '1020', NULL, NULL, 'posted', 4, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `ar_receipt_allocations`
--

CREATE TABLE `ar_receipt_allocations` (
  `id` bigint(20) NOT NULL,
  `receipt_id` bigint(20) NOT NULL,
  `invoice_id` bigint(20) NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ar_receipt_allocations`
--

INSERT INTO `ar_receipt_allocations` (`id`, `receipt_id`, `invoice_id`, `amount`, `created_at`) VALUES
(1, 1, 1, 107000.00, '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) NOT NULL,
  `user_id` int(11) NOT NULL,
  `action` varchar(50) NOT NULL COMMENT 'create, update, delete, post, void',
  `module` varchar(50) NOT NULL,
  `record_id` bigint(20) DEFAULT NULL,
  `table_name` varchar(100) DEFAULT NULL,
  `changes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'old and new values' CHECK (json_valid(`changes`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `module`, `record_id`, `table_name`, `changes`, `ip_address`, `user_agent`, `created_at`) VALUES
(1, 1, 'create', 'gl', 5, 'gl_entries', '{\"date\":\"2025-10-17\",\"document_no\":\"DBG-1760686992\",\"description\":\"Debug sale\",\"module\":\"sales\",\"lines\":[{\"account_code\":\"1010\",\"debit\":5000,\"credit\":0,\"memo\":\"รับเงินสด\"},{\"account_code\":\"4010\",\"debit\":0,\"credit\":5000,\"memo\":\"รายได้\"}],\"auto_post\":false}', NULL, NULL, '2025-10-17 07:43:12'),
(2, 1, 'create', 'gl', 6, 'gl_entries', '{\"date\":\"2025-10-17\",\"document_no\":\"INV-TEST-1760687032\",\"description\":\"ทดสอบการขาย (จากสคริปต์)\",\"lines\":[{\"account_code\":\"1010\",\"debit\":5000,\"credit\":0,\"memo\":\"รับเงินสด\"},{\"account_code\":\"4010\",\"debit\":0,\"credit\":5000,\"memo\":\"รายได้จากการขาย\"}],\"auto_post\":false,\"module\":\"sales\"}', '::1', NULL, '2025-10-17 07:43:52'),
(3, 1, 'create', 'gl', 7, 'gl_entries', '{\"date\":\"2025-10-17\",\"document_no\":\"INV-TEST-1760687049\",\"description\":\"ทดสอบการขาย (จากสคริปต์)\",\"lines\":[{\"account_code\":\"1010\",\"debit\":5000,\"credit\":0,\"memo\":\"รับเงินสด\"},{\"account_code\":\"4010\",\"debit\":0,\"credit\":5000,\"memo\":\"รายได้จากการขาย\"}],\"auto_post\":false,\"module\":\"sales\"}', '::1', NULL, '2025-10-17 07:44:09'),
(4, 1, 'post', 'gl', 7, 'gl_entries', NULL, '::1', NULL, '2025-10-17 07:49:10'),
(5, 1, 'post', 'gl', 6, 'gl_entries', NULL, '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36', '2025-10-17 07:50:49'),
(6, 1, 'post', 'gl', 5, 'gl_entries', NULL, '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36', '2025-10-17 07:50:54'),
(7, 1, 'create', 'gl', 8, 'gl_entries', '{\"date\":\"2025-10-17\",\"module\":\"ap\",\"document_no\":\"INV-TEST-001\",\"description\":\"ทดสอบสร้างใบเจ้าหนี้ สำหรับ บริษัท ซัพพลายเออร์ A จำกัด\",\"lines\":[{\"account_code\":\"2010\",\"debit\":0,\"credit\":1000,\"memo\":\"เจ้าหนี้ - สินค้า\"},{\"account_code\":\"5010\",\"debit\":1000,\"credit\":0,\"memo\":\"ต้นทุนขาย\"}],\"auto_post\":false}', NULL, NULL, '2025-10-17 08:23:45'),
(8, 1, 'post', 'gl', 8, 'gl_entries', NULL, '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36', '2025-10-17 08:24:06'),
(9, 1, 'bulk_update', 'settings', NULL, 'system_settings', '{\"settings\":{\"company_name\":\"บริษัท ตัวอย่าง จำกัด\",\"company_name_en\":\"Example Company Limited\",\"tax_id\":\"0105558000000\",\"phone\":\"02-9999999\",\"address\":\"999 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900\",\"vat_rate\":\"7\",\"wht_rate\":\"3\",\"decimal_places\":\"2\",\"currency\":\"THB\",\"fiscal_year_start\":\"01-01\",\"items_per_page\":\"25\",\"session_timeout\":\"1440\"}}', '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36', '2025-10-17 10:33:56'),
(10, 1, 'bulk_update', 'settings', NULL, 'system_settings', '{\"settings\":{\"company_name\":\"บริษัท ตัวอย่าง จำกัด\",\"company_name_en\":\"Example Company Limited\",\"tax_id\":\"0105558000000\",\"phone\":\"02-9999999\",\"address\":\"999 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900\",\"vat_rate\":\"7\",\"wht_rate\":\"3\",\"decimal_places\":\"2\",\"currency\":\"THB\",\"fiscal_year_start\":\"01-01\"}}', '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0', '2025-10-17 10:54:30'),
(11, 1, 'bulk_update', 'settings', NULL, 'system_settings', '{\"settings\":{\"company_name\":\"บริษัท ตัวอย่าง จำกัด\",\"company_name_en\":\"Example Company Limited\",\"tax_id\":\"0105558000000\",\"phone\":\"02-9999999\",\"address\":\"999 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900\",\"vat_rate\":\"7\",\"wht_rate\":\"3\",\"decimal_places\":\"2\",\"currency\":\"THB\",\"fiscal_year_start\":\"01-01\"}}', '::1', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36', '2025-10-17 11:44:26');

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `tax_id` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `contact_person` varchar(100) DEFAULT NULL,
  `credit_limit` decimal(15,2) DEFAULT 0.00,
  `credit_days` int(11) DEFAULT 0,
  `ar_account_code` varchar(20) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `code`, `name`, `tax_id`, `address`, `phone`, `email`, `contact_person`, `credit_limit`, `credit_days`, `ar_account_code`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'C0001', 'บริษัท เอบีซี จำกัด', '0105556001234', '123 ถ.สุขุมวิท แขวงคลองตัน เขตคลองเตย กทม. 10110', '02-1234567', 'contact@abc.co.th', NULL, 500000.00, 30, '1030', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(2, 'C0002', 'ห้างหุ้นส่วน สยามเทรด', '0125556002345', '456 ถ.พระราม 4 แขวงพระโขนง เขตคลองเตย กทม. 10110', '02-2345678', 'info@siamtrade.com', NULL, 300000.00, 45, '1030', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(3, 'C0003', 'ร้านค้าปลีกทั่วไป', NULL, '789 ถ.รัชดา แขวงห้วยขวาง เขตห้วยขวาง กทม. 10310', '02-3456789', NULL, NULL, 0.00, 0, '1030', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `gl_accounts`
--

CREATE TABLE `gl_accounts` (
  `id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `name_en` varchar(255) DEFAULT NULL,
  `type` enum('asset','liability','equity','revenue','expense') NOT NULL,
  `category` varchar(50) DEFAULT NULL COMMENT 'cash, receivable, inventory, etc.',
  `parent_id` int(11) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `is_system` tinyint(1) DEFAULT 0 COMMENT 'system accounts cannot be deleted',
  `balance_side` enum('debit','credit') NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `gl_accounts`
--

INSERT INTO `gl_accounts` (`id`, `code`, `name`, `name_en`, `type`, `category`, `parent_id`, `is_active`, `is_system`, `balance_side`, `created_at`, `updated_at`) VALUES
(1, '1000', 'สินทรัพย์หมุนเวียน', 'Current Assets', 'asset', 'current', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 12:21:23'),
(2, '1010', 'เงินสด', 'Cash', 'asset', 'cash', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(3, '1020', 'เงินฝากธนาคาร', 'Cash in Bank', 'asset', 'cash', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(4, '1030', 'ลูกหนี้การค้า', 'Accounts Receivable', 'asset', 'receivable', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(5, '1040', 'ลูกหนี้อื่น', 'Other Receivables', 'asset', 'receivable', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(6, '1050', 'สินค้าคงเหลือ', 'Inventory', 'asset', 'inventory', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(7, '1060', 'วัตถุดิบ', 'Raw Materials', 'asset', 'inventory', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(8, '1070', 'ภาษีซื้อรอเครดิต', 'Input VAT', 'asset', 'tax', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(9, '1500', 'สินทรัพย์ถาวร', 'Fixed Assets', 'asset', 'fixed', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(10, '1510', 'ที่ดิน', 'Land', 'asset', 'fixed', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(11, '1520', 'อาคาร', 'Building', 'asset', 'fixed', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(12, '1521', 'ค่าเสื่อมราคาสะสม-อาคาร', 'Accumulated Depreciation - Building', 'asset', 'fixed', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(13, '1530', 'เครื่องจักร', 'Machinery', 'asset', 'fixed', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(14, '1531', 'ค่าเสื่อมราคาสะสม-เครื่องจักร', 'Accumulated Depreciation - Machinery', 'asset', 'fixed', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(15, '1540', 'ยานพาหนะ', 'Vehicles', 'asset', 'fixed', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(16, '1541', 'ค่าเสื่อมราคาสะสม-ยานพาหนะ', 'Accumulated Depreciation - Vehicles', 'asset', 'fixed', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(17, '1550', 'เครื่องใช้สำนักงาน', 'Office Equipment', 'asset', 'fixed', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(18, '1551', 'ค่าเสื่อมราคาสะสม-เครื่องใช้สำนักงาน', 'Accumulated Depreciation - Equipment', 'asset', 'fixed', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(19, '2000', 'หนี้สินหมุนเวียน', 'Current Liabilities', 'liability', 'current', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(20, '2010', 'เจ้าหนี้การค้า', 'Accounts Payable', 'liability', 'payable', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(21, '2020', 'เจ้าหนี้อื่น', 'Other Payables', 'liability', 'payable', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(22, '2030', 'ภาษีขายรอนำส่ง', 'Output VAT', 'liability', 'tax', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(23, '2040', 'ภาษีหัก ณ ที่จ่าย รอนำส่ง', 'Withholding Tax Payable', 'liability', 'tax', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(24, '2050', 'เงินเดือนค้างจ่าย', 'Accrued Salaries', 'liability', 'accrued', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(25, '2500', 'หนี้สินระยะยาว', 'Long-term Liabilities', 'liability', 'longterm', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(26, '2510', 'เงินกู้ยืมระยะยาว', 'Long-term Loans', 'liability', 'loan', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(27, '3000', 'ส่วนของเจ้าของ', 'Owner\'s Equity', 'equity', 'capital', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(28, '3010', 'ทุนจดทะเบียน', 'Registered Capital', 'equity', 'capital', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(29, '3020', 'กำไร(ขาดทุน)สะสม', 'Retained Earnings', 'equity', 'retained', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(30, '3030', 'กำไร(ขาดทุน)สุทธิปีปัจจุบัน', 'Current Year P/L', 'equity', 'current', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(31, '4000', 'รายได้', 'Revenue', 'revenue', 'sales', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(32, '4010', 'รายได้จากการขาย', 'Sales Revenue', 'revenue', 'sales', NULL, 1, 1, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(33, '4020', 'รายได้จากบริการ', 'Service Revenue', 'revenue', 'service', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(34, '4030', 'รายได้อื่น', 'Other Income', 'revenue', 'other', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(35, '4040', 'ดอกเบี้ยรับ', 'Interest Income', 'revenue', 'interest', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(36, '4900', 'ส่วนลดรับ', 'Purchase Discount', 'revenue', 'discount', NULL, 1, 0, 'credit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(37, '5000', 'ต้นทุนขาย', 'Cost of Goods Sold', 'expense', 'cogs', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(38, '5010', 'ต้นทุนสินค้า', 'Cost of Sales', 'expense', 'cogs', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(39, '5020', 'ต้นทุนบริการ', 'Cost of Services', 'expense', 'cogs', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(40, '6000', 'ค่าใช้จ่ายในการดำเนินงาน', 'Operating Expenses', 'expense', 'operating', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(41, '6010', 'เงินเดือนและค่าแรง', 'Salaries and Wages', 'expense', 'salary', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(42, '6020', 'ค่าเช่า', 'Rent Expense', 'expense', 'rent', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(43, '6030', 'ค่าสาธารณูปโภค', 'Utilities', 'expense', 'utilities', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(44, '6040', 'ค่าใช้จ่ายสำนักงาน', 'Office Expenses', 'expense', 'office', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(45, '6050', 'ค่าเบี้ยประกันภัย', 'Insurance Expense', 'expense', 'insurance', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(46, '6060', 'ค่าเสื่อมราคา', 'Depreciation Expense', 'expense', 'depreciation', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(47, '6070', 'ค่าขนส่ง', 'Transportation Expense', 'expense', 'transport', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(48, '6080', 'ค่าโฆษณาและการตลาด', 'Advertising & Marketing', 'expense', 'marketing', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(49, '6090', 'ค่าใช้จ่ายเบ็ดเตล็ด', 'Miscellaneous Expense', 'expense', 'misc', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(50, '6900', 'ส่วนลดจ่าย', 'Sales Discount', 'expense', 'discount', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(51, '7000', 'ค่าใช้จ่ายทางการเงิน', 'Financial Expenses', 'expense', 'financial', NULL, 1, 1, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(52, '7010', 'ดอกเบี้ยจ่าย', 'Interest Expense', 'expense', 'interest', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(53, '7020', 'ค่าธรรมเนียมธนาคาร', 'Bank Charges', 'expense', 'bank', NULL, 1, 0, 'debit', '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `gl_entries`
--

CREATE TABLE `gl_entries` (
  `id` bigint(20) NOT NULL,
  `entry_no` varchar(50) NOT NULL,
  `date` date NOT NULL,
  `module` varchar(50) NOT NULL COMMENT 'sales, purchase, ar, ap, gl, inventory',
  `document_no` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `status` enum('draft','posted','void') DEFAULT 'draft',
  `posted_by` int(11) DEFAULT NULL,
  `posted_at` timestamp NULL DEFAULT NULL,
  `voided_by` int(11) DEFAULT NULL,
  `voided_at` timestamp NULL DEFAULT NULL,
  `void_reason` text DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `gl_entries`
--

INSERT INTO `gl_entries` (`id`, `entry_no`, `date`, `module`, `document_no`, `description`, `reference`, `status`, `posted_by`, `posted_at`, `voided_by`, `voided_at`, `void_reason`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'JV-2025-0001', '2025-10-01', 'gl', 'OPENING', 'ยอดยกมา ณ วันที่ 1 ต.ค. 2025', NULL, 'posted', 1, '2025-10-17 06:45:07', NULL, NULL, NULL, 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(2, 'SL-2025-001', '2025-10-05', 'sales', 'INV-2025-001', 'ขายสินค้าเชื่อ - บริษัท เอบีซี จำกัด', NULL, 'posted', 2, '2025-10-17 06:45:07', NULL, NULL, NULL, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(3, 'PU-2025-001', '2025-10-10', 'purchase', 'PO-2025-001', 'ซื้อวัตถุดิบเชื่อ - บริษัท ซัพพลายเออร์ A จำกัด', NULL, 'posted', 2, '2025-10-17 06:45:07', NULL, NULL, NULL, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(4, 'AR-2025-001', '2025-10-15', 'ar', 'RV-2025-001', 'รับชำระเงินจากลูกค้า - บริษัท เอบีซี จำกัด', NULL, 'posted', 2, '2025-10-17 06:45:07', NULL, NULL, NULL, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(5, 'SA-2025-0001', '2025-10-17', 'sales', 'DBG-1760686992', 'Debug sale', NULL, 'posted', 1, '2025-10-17 07:50:54', NULL, NULL, NULL, 1, '2025-10-17 07:43:12', '2025-10-17 07:50:54'),
(6, 'SA-2025-0002', '2025-10-17', 'sales', 'INV-TEST-1760687032', 'ทดสอบการขาย (จากสคริปต์)', NULL, 'posted', 1, '2025-10-17 07:50:49', NULL, NULL, NULL, 1, '2025-10-17 07:43:52', '2025-10-17 07:50:49'),
(7, 'SA-2025-0003', '2025-10-17', 'sales', 'INV-TEST-1760687049', 'ทดสอบการขาย (จากสคริปต์)', NULL, 'posted', 1, '2025-10-17 07:49:10', NULL, NULL, NULL, 1, '2025-10-17 07:44:09', '2025-10-17 07:49:10'),
(8, 'AP-2025-0001', '2025-10-17', 'ap', 'INV-TEST-001', 'ทดสอบสร้างใบเจ้าหนี้ สำหรับ บริษัท ซัพพลายเออร์ A จำกัด', NULL, 'posted', 1, '2025-10-17 08:24:06', NULL, NULL, NULL, 1, '2025-10-17 08:23:45', '2025-10-17 08:24:06');

-- --------------------------------------------------------

--
-- Table structure for table `gl_lines`
--

CREATE TABLE `gl_lines` (
  `id` bigint(20) NOT NULL,
  `entry_id` bigint(20) NOT NULL,
  `account_code` varchar(20) NOT NULL,
  `debit` decimal(15,2) DEFAULT 0.00,
  `credit` decimal(15,2) DEFAULT 0.00,
  `memo` varchar(255) DEFAULT NULL,
  `dimension1` varchar(50) DEFAULT NULL COMMENT 'cost center, department, etc.',
  `dimension2` varchar(50) DEFAULT NULL COMMENT 'project, location, etc.',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `gl_lines`
--

INSERT INTO `gl_lines` (`id`, `entry_id`, `account_code`, `debit`, `credit`, `memo`, `dimension1`, `dimension2`, `created_at`) VALUES
(1, 1, '1010', 100000.00, 0.00, 'เงินสดยกมา', NULL, NULL, '2025-10-17 06:45:07'),
(2, 1, '1020', 500000.00, 0.00, 'เงินฝากธนาคารยกมา', NULL, NULL, '2025-10-17 06:45:07'),
(3, 1, '1050', 200000.00, 0.00, 'สินค้าคงเหลือยกมา', NULL, NULL, '2025-10-17 06:45:07'),
(4, 1, '3010', 0.00, 500000.00, 'ทุนจดทะเบียน', NULL, NULL, '2025-10-17 06:45:07'),
(5, 1, '3020', 0.00, 300000.00, 'กำไรสะสมยกมา', NULL, NULL, '2025-10-17 06:45:07'),
(6, 2, '1030', 107000.00, 0.00, 'ลูกหนี้ - INV-2025-001', NULL, NULL, '2025-10-17 06:45:07'),
(7, 2, '4010', 0.00, 100000.00, 'รายได้จากการขาย', NULL, NULL, '2025-10-17 06:45:07'),
(8, 2, '2030', 0.00, 7000.00, 'ภาษีขาย 7%', NULL, NULL, '2025-10-17 06:45:07'),
(9, 3, '5010', 50000.00, 0.00, 'ต้นทุนสินค้า', NULL, NULL, '2025-10-17 06:45:07'),
(10, 3, '1070', 3500.00, 0.00, 'ภาษีซื้อ 7%', NULL, NULL, '2025-10-17 06:45:07'),
(11, 3, '2010', 0.00, 53500.00, 'เจ้าหนี้ - PO-2025-001', NULL, NULL, '2025-10-17 06:45:07'),
(12, 4, '1020', 107000.00, 0.00, 'รับชำระเงินโอนธนาคาร', NULL, NULL, '2025-10-17 06:45:07'),
(13, 4, '1030', 0.00, 107000.00, 'ลดลูกหนี้ - INV-2025-001', NULL, NULL, '2025-10-17 06:45:07'),
(14, 5, '1010', 5000.00, 0.00, 'รับเงินสด', NULL, NULL, '2025-10-17 07:43:12'),
(15, 5, '4010', 0.00, 5000.00, 'รายได้', NULL, NULL, '2025-10-17 07:43:12'),
(16, 6, '1010', 5000.00, 0.00, 'รับเงินสด', NULL, NULL, '2025-10-17 07:43:52'),
(17, 6, '4010', 0.00, 5000.00, 'รายได้จากการขาย', NULL, NULL, '2025-10-17 07:43:52'),
(18, 7, '1010', 5000.00, 0.00, 'รับเงินสด', NULL, NULL, '2025-10-17 07:44:09'),
(19, 7, '4010', 0.00, 5000.00, 'รายได้จากการขาย', NULL, NULL, '2025-10-17 07:44:09'),
(20, 8, '2010', 0.00, 1000.00, 'เจ้าหนี้ - สินค้า', NULL, NULL, '2025-10-17 08:23:45'),
(21, 8, '5010', 1000.00, 0.00, 'ต้นทุนขาย', NULL, NULL, '2025-10-17 08:23:45');

-- --------------------------------------------------------

--
-- Table structure for table `inventory_items`
--

CREATE TABLE `inventory_items` (
  `id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `unit` varchar(20) NOT NULL,
  `category` varchar(50) DEFAULT NULL,
  `cost_method` enum('fifo','lifo','average') DEFAULT 'average',
  `inventory_account_code` varchar(20) NOT NULL,
  `cogs_account_code` varchar(20) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `inventory_items`
--

INSERT INTO `inventory_items` (`id`, `code`, `name`, `description`, `unit`, `category`, `cost_method`, `inventory_account_code`, `cogs_account_code`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'P0001', 'สินค้า A', 'สินค้าประเภท A คุณภาพดี', 'ชิ้น', 'สินค้าหลัก', 'average', '1050', '5010', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(2, 'P0002', 'สินค้า B', 'สินค้าประเภท B ขายดี', 'ชิ้น', 'สินค้าหลัก', 'fifo', '1050', '5010', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(3, 'P0003', 'วัตถุดิบ X', 'วัตถุดิบสำหรับผลิต', 'กก.', 'วัตถุดิบ', 'average', '1060', '5010', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `inventory_movements`
--

CREATE TABLE `inventory_movements` (
  `id` bigint(20) NOT NULL,
  `movement_no` varchar(50) NOT NULL,
  `movement_date` date NOT NULL,
  `item_id` int(11) NOT NULL,
  `type` enum('in','out','adjust') NOT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `unit_cost` decimal(15,2) DEFAULT NULL,
  `total_cost` decimal(15,2) DEFAULT NULL,
  `reference_module` varchar(50) DEFAULT NULL,
  `reference_id` bigint(20) DEFAULT NULL,
  `gl_entry_id` bigint(20) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `purchase_invoices`
--

CREATE TABLE `purchase_invoices` (
  `id` bigint(20) NOT NULL,
  `invoice_no` varchar(50) NOT NULL,
  `invoice_date` date NOT NULL,
  `supplier_id` int(11) NOT NULL,
  `purchase_type` enum('cash','credit') NOT NULL,
  `payment_terms` varchar(100) DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL,
  `discount` decimal(15,2) DEFAULT 0.00,
  `tax_amount` decimal(15,2) DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL,
  `paid_amount` decimal(15,2) DEFAULT 0.00,
  `status` enum('draft','posted','partial','paid','void') DEFAULT 'draft',
  `gl_entry_id` bigint(20) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `purchase_invoices`
--

INSERT INTO `purchase_invoices` (`id`, `invoice_no`, `invoice_date`, `supplier_id`, `purchase_type`, `payment_terms`, `due_date`, `subtotal`, `discount`, `tax_amount`, `total_amount`, `paid_amount`, `status`, `gl_entry_id`, `notes`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'PO-2025-001', '2025-10-10', 1, 'credit', NULL, NULL, 50000.00, 0.00, 3500.00, 53500.00, 0.00, 'posted', 3, NULL, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `purchase_invoice_lines`
--

CREATE TABLE `purchase_invoice_lines` (
  `id` bigint(20) NOT NULL,
  `invoice_id` bigint(20) NOT NULL,
  `line_no` int(11) NOT NULL,
  `description` varchar(255) NOT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `discount` decimal(15,2) DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL,
  `expense_account_code` varchar(20) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `purchase_invoice_lines`
--

INSERT INTO `purchase_invoice_lines` (`id`, `invoice_id`, `line_no`, `description`, `quantity`, `unit_price`, `discount`, `line_total`, `expense_account_code`, `created_at`) VALUES
(1, 1, 1, 'ซื้อวัตถุดิบ', 100.00, 500.00, 0.00, 50000.00, '5010', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `name_th` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `permissions` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`permissions`)),
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `name_th`, `description`, `permissions`, `created_at`) VALUES
(1, 'admin', 'ผู้ดูแลระบบ', 'Full system access', '[\"all\"]', '2025-10-17 06:45:07'),
(2, 'accountant', 'นักบัญชี', 'Accounting operations', '[\"gl\",\"reports\",\"sales\",\"purchase\",\"ar\",\"ap\"]', '2025-10-17 06:45:07'),
(3, 'sales', 'ฝ่ายขาย', 'Sales module access', '[\"sales\",\"customers\"]', '2025-10-17 06:45:07'),
(4, 'purchasing', 'ฝ่ายจัดซื้อ', 'Purchase module access', '[\"purchase\",\"suppliers\"]', '2025-10-17 06:45:07'),
(5, 'viewer', 'ผู้ดูข้อมูล', 'Read-only access', '[\"reports:view\"]', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `sales_invoices`
--

CREATE TABLE `sales_invoices` (
  `id` bigint(20) NOT NULL,
  `invoice_no` varchar(50) NOT NULL,
  `invoice_date` date NOT NULL,
  `customer_id` int(11) NOT NULL,
  `sale_type` enum('cash','credit') NOT NULL,
  `payment_terms` varchar(100) DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL,
  `discount` decimal(15,2) DEFAULT 0.00,
  `tax_amount` decimal(15,2) DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL,
  `paid_amount` decimal(15,2) DEFAULT 0.00,
  `status` enum('draft','posted','partial','paid','void') DEFAULT 'draft',
  `gl_entry_id` bigint(20) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sales_invoices`
--

INSERT INTO `sales_invoices` (`id`, `invoice_no`, `invoice_date`, `customer_id`, `sale_type`, `payment_terms`, `due_date`, `subtotal`, `discount`, `tax_amount`, `total_amount`, `paid_amount`, `status`, `gl_entry_id`, `notes`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'INV-2025-001', '2025-10-05', 1, 'credit', NULL, NULL, 100000.00, 0.00, 7000.00, 107000.00, 107000.00, 'paid', 2, NULL, 2, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `sales_invoice_lines`
--

CREATE TABLE `sales_invoice_lines` (
  `id` bigint(20) NOT NULL,
  `invoice_id` bigint(20) NOT NULL,
  `line_no` int(11) NOT NULL,
  `description` varchar(255) NOT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `discount` decimal(15,2) DEFAULT 0.00,
  `line_total` decimal(15,2) NOT NULL,
  `revenue_account_code` varchar(20) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sales_invoice_lines`
--

INSERT INTO `sales_invoice_lines` (`id`, `invoice_id`, `line_no`, `description`, `quantity`, `unit_price`, `discount`, `line_total`, `revenue_account_code`, `created_at`) VALUES
(1, 1, 1, 'ขายสินค้า A', 50.00, 2000.00, 0.00, 100000.00, '4010', '2025-10-17 06:45:07');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(128) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token` varchar(255) NOT NULL,
  `csrf_token` varchar(64) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `tax_id` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `contact_person` varchar(100) DEFAULT NULL,
  `credit_days` int(11) DEFAULT 0,
  `ap_account_code` varchar(20) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `suppliers`
--

INSERT INTO `suppliers` (`id`, `code`, `name`, `tax_id`, `address`, `phone`, `email`, `contact_person`, `credit_days`, `ap_account_code`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'S0001', 'บริษัท ซัพพลายเออร์ A จำกัด', '', '100 ถ.พหลโยธิน แขวงสามเสนใน เขตพญาไท กทม. 10400', '02-5551111', 'sales@suppliera.co.th', '', 30, '2010', 1, '2025-10-17 06:45:07', '2025-10-17 10:55:13'),
(2, 'S0002', 'บริษัท วัตถุดิบดี จำกัด', '0105557002222', '200 ถ.บางนา แขวงบางนา เขตบางนา กทม. 10260', '02-5552222', 'contact@material.co.th', NULL, 45, '2010', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(3, 'S0003', 'ห้างหุ้นส่วน สินค้าคุณภาพ', '0125557003333', '300 ถ.ลาดพร้าว แขวงจอมพล เขตจตุจักร กทม. 10900', '02-5553333', 'info@quality.com', NULL, 60, '2010', 1, '2025-10-17 06:45:07', '2025-10-17 06:45:07'),
(4, 'SUP001', 'บริษัท เอ นิวเทค จำกัด', '0105550123456', '', '021234567', 'contact@anewtech.co.th', 'นายวรพล', 30, '2010', 1, '2025-10-17 08:12:14', '2025-10-17 08:12:14'),
(5, 'SUP002', 'บริษัท บี ซัพพลายส์ จำกัด', '0105550654321', '', '022345678', 'sales@bsupplies.co.th', 'นางสาวอรทัย', 15, '2010', 1, '2025-10-17 08:12:14', '2025-10-17 08:12:14'),
(6, 'SUP003', 'บริษัท ซี เซอร์วิส จำกัด', '0105550987654', '', '023456789', 'info@cservice.co.th', 'นายสมชาย', 45, '2010', 1, '2025-10-17 08:12:14', '2025-10-17 08:12:14'),
(7, 'SUP004', 'ห้างหุ้นส่วนจำกัด ดี เทรดดิ้ง', '0105550112233', '', '024567890', 'support@dtrading.co.th', 'นางสาววิภา', 60, '2010', 1, '2025-10-17 08:12:14', '2025-10-17 08:12:14'),
(8, 'SUP005', 'บริษัท อี คอนซัลท์ จำกัด', '0105550777766', '', '025678901', 'hello@econsult.co.th', 'นายธนา', 30, '2010', 1, '2025-10-17 08:12:14', '2025-10-17 08:12:14'),
(9, 'SUP100', 'Supplier 100 Updated', NULL, NULL, '0899999999', 'sup100upd@example.com', NULL, NULL, '2010', 0, '2025-10-17 09:16:17', '2025-10-17 09:17:25');

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `id` int(11) NOT NULL,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`id`, `setting_key`, `setting_value`, `description`, `updated_by`, `updated_at`) VALUES
(1, 'company_name', 'บริษัท ตัวอย่าง จำกัด', 'Company name (Thai)', 1, '2025-10-17 11:44:26'),
(2, 'company_name_en', 'Example Company Limited', 'Company name (English)', 1, '2025-10-17 11:44:26'),
(3, 'tax_id', '0105558000000', 'Company tax ID', 1, '2025-10-17 11:44:26'),
(4, 'address', '999 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900', 'Company address', 1, '2025-10-17 11:44:26'),
(5, 'phone', '02-9999999', 'Company phone', 1, '2025-10-17 11:44:26'),
(6, 'vat_rate', '7', 'VAT rate percentage', 1, '2025-10-17 11:44:26'),
(7, 'wht_rate', '3', 'Withholding tax rate percentage', 1, '2025-10-17 11:44:26'),
(8, 'fiscal_year_start', '01-01', 'Fiscal year start (MM-DD)', 1, '2025-10-17 11:44:26'),
(9, 'currency', 'THB', 'Base currency', 1, '2025-10-17 11:44:26'),
(10, 'decimal_places', '2', 'Decimal places for amounts', 1, '2025-10-17 11:44:26'),
(11, 'items_per_page', '25', NULL, 1, '2025-10-17 10:33:56'),
(12, 'session_timeout', '1440', NULL, 1, '2025-10-17 10:33:56');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `email` varchar(100) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `role_id` int(11) NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `password_hash`, `email`, `full_name`, `role_id`, `is_active`, `last_login`, `created_at`, `updated_at`) VALUES
(1, 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@example.com', 'ผู้ดูแลระบบ', 1, 1, '2025-10-17 12:22:52', '2025-10-17 06:45:07', '2025-10-17 12:22:52'),
(2, 'accountant1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'accountant@example.com', 'สมชาย ใจดี', 2, 1, NULL, '2025-10-17 06:45:07', '2025-10-17 12:21:14'),
(3, 'sales1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'sales@example.com', 'สมหญิง รักสุข', 3, 1, NULL, '2025-10-17 06:45:07', '2025-10-17 06:45:07');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accounting_periods`
--
ALTER TABLE `accounting_periods`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_period` (`year`,`period`),
  ADD KEY `closed_by` (`closed_by`),
  ADD KEY `idx_dates` (`start_date`,`end_date`);

--
-- Indexes for table `ap_payments`
--
ALTER TABLE `ap_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payment_no` (`payment_no`),
  ADD KEY `bank_account_code` (`bank_account_code`),
  ADD KEY `gl_entry_id` (`gl_entry_id`),
  ADD KEY `approved_by` (`approved_by`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_payment_no` (`payment_no`),
  ADD KEY `idx_date` (`payment_date`),
  ADD KEY `idx_supplier` (`supplier_id`);

--
-- Indexes for table `ap_payment_allocations`
--
ALTER TABLE `ap_payment_allocations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_payment` (`payment_id`),
  ADD KEY `idx_invoice` (`invoice_id`);

--
-- Indexes for table `ar_receipts`
--
ALTER TABLE `ar_receipts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `receipt_no` (`receipt_no`),
  ADD KEY `bank_account_code` (`bank_account_code`),
  ADD KEY `gl_entry_id` (`gl_entry_id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_receipt_no` (`receipt_no`),
  ADD KEY `idx_date` (`receipt_date`),
  ADD KEY `idx_customer` (`customer_id`);

--
-- Indexes for table `ar_receipt_allocations`
--
ALTER TABLE `ar_receipt_allocations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_receipt` (`receipt_id`),
  ADD KEY `idx_invoice` (`invoice_id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_module` (`module`),
  ADD KEY `idx_created` (`created_at`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `ar_account_code` (`ar_account_code`),
  ADD KEY `idx_code` (`code`),
  ADD KEY `idx_name` (`name`);

--
-- Indexes for table `gl_accounts`
--
ALTER TABLE `gl_accounts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `parent_id` (`parent_id`),
  ADD KEY `idx_code` (`code`),
  ADD KEY `idx_type` (`type`),
  ADD KEY `idx_active` (`is_active`);

--
-- Indexes for table `gl_entries`
--
ALTER TABLE `gl_entries`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `entry_no` (`entry_no`),
  ADD KEY `posted_by` (`posted_by`),
  ADD KEY `voided_by` (`voided_by`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_date` (`date`),
  ADD KEY `idx_module` (`module`),
  ADD KEY `idx_document` (`document_no`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `gl_lines`
--
ALTER TABLE `gl_lines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_entry` (`entry_id`),
  ADD KEY `idx_account` (`account_code`);

--
-- Indexes for table `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `inventory_account_code` (`inventory_account_code`),
  ADD KEY `cogs_account_code` (`cogs_account_code`),
  ADD KEY `idx_code` (`code`);

--
-- Indexes for table `inventory_movements`
--
ALTER TABLE `inventory_movements`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `movement_no` (`movement_no`),
  ADD KEY `gl_entry_id` (`gl_entry_id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_item` (`item_id`),
  ADD KEY `idx_date` (`movement_date`);

--
-- Indexes for table `purchase_invoices`
--
ALTER TABLE `purchase_invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_no` (`invoice_no`),
  ADD KEY `gl_entry_id` (`gl_entry_id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_invoice_no` (`invoice_no`),
  ADD KEY `idx_date` (`invoice_date`),
  ADD KEY `idx_supplier` (`supplier_id`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `purchase_invoice_lines`
--
ALTER TABLE `purchase_invoice_lines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `expense_account_code` (`expense_account_code`),
  ADD KEY `idx_invoice` (`invoice_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `sales_invoices`
--
ALTER TABLE `sales_invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_no` (`invoice_no`),
  ADD KEY `gl_entry_id` (`gl_entry_id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_invoice_no` (`invoice_no`),
  ADD KEY `idx_date` (`invoice_date`),
  ADD KEY `idx_customer` (`customer_id`),
  ADD KEY `idx_status` (`status`);

--
-- Indexes for table `sales_invoice_lines`
--
ALTER TABLE `sales_invoice_lines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `revenue_account_code` (`revenue_account_code`),
  ADD KEY `idx_invoice` (`invoice_id`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `idx_token` (`token`),
  ADD KEY `idx_user` (`user_id`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `ap_account_code` (`ap_account_code`),
  ADD KEY `idx_code` (`code`),
  ADD KEY `idx_name` (`name`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `setting_key` (`setting_key`),
  ADD KEY `updated_by` (`updated_by`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_role` (`role_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `accounting_periods`
--
ALTER TABLE `accounting_periods`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `ap_payments`
--
ALTER TABLE `ap_payments`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ap_payment_allocations`
--
ALTER TABLE `ap_payment_allocations`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ar_receipts`
--
ALTER TABLE `ar_receipts`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `ar_receipt_allocations`
--
ALTER TABLE `ar_receipt_allocations`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `gl_accounts`
--
ALTER TABLE `gl_accounts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=54;

--
-- AUTO_INCREMENT for table `gl_entries`
--
ALTER TABLE `gl_entries`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `gl_lines`
--
ALTER TABLE `gl_lines`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `inventory_items`
--
ALTER TABLE `inventory_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `inventory_movements`
--
ALTER TABLE `inventory_movements`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `purchase_invoices`
--
ALTER TABLE `purchase_invoices`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `purchase_invoice_lines`
--
ALTER TABLE `purchase_invoice_lines`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `sales_invoices`
--
ALTER TABLE `sales_invoices`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `sales_invoice_lines`
--
ALTER TABLE `sales_invoice_lines`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `suppliers`
--
ALTER TABLE `suppliers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `system_settings`
--
ALTER TABLE `system_settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `accounting_periods`
--
ALTER TABLE `accounting_periods`
  ADD CONSTRAINT `accounting_periods_ibfk_1` FOREIGN KEY (`closed_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `ap_payments`
--
ALTER TABLE `ap_payments`
  ADD CONSTRAINT `ap_payments_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  ADD CONSTRAINT `ap_payments_ibfk_2` FOREIGN KEY (`bank_account_code`) REFERENCES `gl_accounts` (`code`),
  ADD CONSTRAINT `ap_payments_ibfk_3` FOREIGN KEY (`gl_entry_id`) REFERENCES `gl_entries` (`id`),
  ADD CONSTRAINT `ap_payments_ibfk_4` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `ap_payments_ibfk_5` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `ap_payment_allocations`
--
ALTER TABLE `ap_payment_allocations`
  ADD CONSTRAINT `ap_payment_allocations_ibfk_1` FOREIGN KEY (`payment_id`) REFERENCES `ap_payments` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ap_payment_allocations_ibfk_2` FOREIGN KEY (`invoice_id`) REFERENCES `purchase_invoices` (`id`);

--
-- Constraints for table `ar_receipts`
--
ALTER TABLE `ar_receipts`
  ADD CONSTRAINT `ar_receipts_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `ar_receipts_ibfk_2` FOREIGN KEY (`bank_account_code`) REFERENCES `gl_accounts` (`code`),
  ADD CONSTRAINT `ar_receipts_ibfk_3` FOREIGN KEY (`gl_entry_id`) REFERENCES `gl_entries` (`id`),
  ADD CONSTRAINT `ar_receipts_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `ar_receipt_allocations`
--
ALTER TABLE `ar_receipt_allocations`
  ADD CONSTRAINT `ar_receipt_allocations_ibfk_1` FOREIGN KEY (`receipt_id`) REFERENCES `ar_receipts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ar_receipt_allocations_ibfk_2` FOREIGN KEY (`invoice_id`) REFERENCES `sales_invoices` (`id`);

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `customers`
--
ALTER TABLE `customers`
  ADD CONSTRAINT `customers_ibfk_1` FOREIGN KEY (`ar_account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `gl_accounts`
--
ALTER TABLE `gl_accounts`
  ADD CONSTRAINT `gl_accounts_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `gl_accounts` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `gl_entries`
--
ALTER TABLE `gl_entries`
  ADD CONSTRAINT `gl_entries_ibfk_1` FOREIGN KEY (`posted_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `gl_entries_ibfk_2` FOREIGN KEY (`voided_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `gl_entries_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `gl_lines`
--
ALTER TABLE `gl_lines`
  ADD CONSTRAINT `gl_lines_ibfk_1` FOREIGN KEY (`entry_id`) REFERENCES `gl_entries` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `gl_lines_ibfk_2` FOREIGN KEY (`account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD CONSTRAINT `inventory_items_ibfk_1` FOREIGN KEY (`inventory_account_code`) REFERENCES `gl_accounts` (`code`),
  ADD CONSTRAINT `inventory_items_ibfk_2` FOREIGN KEY (`cogs_account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `inventory_movements`
--
ALTER TABLE `inventory_movements`
  ADD CONSTRAINT `inventory_movements_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`id`),
  ADD CONSTRAINT `inventory_movements_ibfk_2` FOREIGN KEY (`gl_entry_id`) REFERENCES `gl_entries` (`id`),
  ADD CONSTRAINT `inventory_movements_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `purchase_invoices`
--
ALTER TABLE `purchase_invoices`
  ADD CONSTRAINT `purchase_invoices_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  ADD CONSTRAINT `purchase_invoices_ibfk_2` FOREIGN KEY (`gl_entry_id`) REFERENCES `gl_entries` (`id`),
  ADD CONSTRAINT `purchase_invoices_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `purchase_invoice_lines`
--
ALTER TABLE `purchase_invoice_lines`
  ADD CONSTRAINT `purchase_invoice_lines_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `purchase_invoices` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `purchase_invoice_lines_ibfk_2` FOREIGN KEY (`expense_account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `sales_invoices`
--
ALTER TABLE `sales_invoices`
  ADD CONSTRAINT `sales_invoices_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `sales_invoices_ibfk_2` FOREIGN KEY (`gl_entry_id`) REFERENCES `gl_entries` (`id`),
  ADD CONSTRAINT `sales_invoices_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `sales_invoice_lines`
--
ALTER TABLE `sales_invoice_lines`
  ADD CONSTRAINT `sales_invoice_lines_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `sales_invoices` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `sales_invoice_lines_ibfk_2` FOREIGN KEY (`revenue_account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD CONSTRAINT `suppliers_ibfk_1` FOREIGN KEY (`ap_account_code`) REFERENCES `gl_accounts` (`code`);

--
-- Constraints for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD CONSTRAINT `system_settings_ibfk_1` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;