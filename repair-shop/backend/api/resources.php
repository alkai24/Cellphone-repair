<?php
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

session_start();
require_once '../config/db.php';
require_once '../helpers/response.php';

$userId = $_SESSION['user_id'] ?? null;
$shopId = $_SESSION['shop_id'] ?? null;
$roles = $_SESSION['roles'] ?? [];
if (!$userId) send_error('Please log in first', 401);

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$resource = $_GET['resource'] ?? ($input['resource'] ?? '');
$isOwner = in_array('owner', $roles, true);
$isManager = in_array('branch_manager', $roles, true);
$isTech = in_array('technician', $roles, true);
$isCustomer = in_array('customer', $roles, true);
$isReceptionist = in_array('receptionist', $roles, true);

function can_manage() { global $isOwner, $isManager; return $isOwner || $isManager; }
function allowed_shop_sql(&$params) {
    global $isOwner, $shopId;
    if ($isOwner) return '';
    $params[] = $shopId;
    return ' AND shop_id = ?';
}

try {
    if ($method === 'GET') {
        if ($resource === 'customers') {
            $params = [];
            $sql = "SELECT c.customer_id, c.first_name, c.last_name, c.phone_number, c.address, COUNT(DISTINCT rj.repair_id) AS repair_count
                    FROM customer c LEFT JOIN cellphone cp ON cp.customer_id = c.customer_id LEFT JOIN repair_job rj ON rj.cellphone_id = cp.cellphone_id";
            if (!$isOwner && !$isCustomer && !in_array('cashier', $roles, true)) { $params[] = $shopId; $sql .= ' JOIN repair_job scoped_job ON scoped_job.cellphone_id = cp.cellphone_id AND scoped_job.shop_id = ?'; }
            if ($isCustomer) { $params[] = $userId; $sql .= ' WHERE c.user_id = ?'; }
            $sql .= ' GROUP BY c.customer_id ORDER BY c.last_name, c.first_name';
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'jobs') {
            $params = [];
            $sql = "SELECT rj.repair_id, rj.job_number, rj.shop_id, rj.cellphone_id, rj.repair_status, rj.problem_description, rj.diagnosis, rj.labor_cost, rj.date_received,
                           CONCAT(c.first_name, ' ', c.last_name) AS customer_name, CONCAT(cp.brand, ' ', cp.model) AS device_name, s.shop_name,
                           rj.technician_id, COALESCE(u.full_name, 'Unassigned') AS technician_name
                    FROM repair_job rj JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id JOIN customer c ON c.customer_id = cp.customer_id
                    JOIN shop s ON s.shop_id = rj.shop_id LEFT JOIN user u ON u.user_id = rj.technician_id WHERE 1=1";
            if ($isTech) { $params[] = $userId; $sql .= ' AND rj.technician_id = ?'; }
            elseif ($isCustomer) { $params[] = $userId; $sql .= ' AND c.user_id = ?'; }
            elseif (!$isOwner) { $params[] = $shopId; $sql .= ' AND rj.shop_id = ?'; }
            $sql .= ' ORDER BY rj.date_received DESC';
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'requests') {
            $params = [];
            $sql = "SELECT rr.request_id, rr.request_number, rr.description, rr.request_date, rr.status,
                           CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                           CONCAT(cp.brand, ' ', cp.model) AS device_name, s.shop_name
                    FROM repair_request rr JOIN customer c ON c.customer_id = rr.customer_id
                    JOIN cellphone cp ON cp.cellphone_id = rr.cellphone_id JOIN shop s ON s.shop_id = rr.shop_id WHERE 1=1";
            if ($isCustomer) { $params[] = $userId; $sql .= ' AND c.user_id = ?'; }
            elseif (!$isOwner) { $params[] = $shopId; $sql .= ' AND rr.shop_id = ?'; }
            $sql .= ' ORDER BY rr.request_date DESC';
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'notes') {
            $params = [$userId];
            $sql = "SELECT rn.note_id, rn.repair_id, rn.note_text, rn.created_at, u.full_name AS author
                    FROM repair_note rn JOIN user u ON u.user_id = rn.user_id JOIN repair_job rj ON rj.repair_id = rn.repair_id
                    JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id JOIN customer c ON c.customer_id = cp.customer_id
                    WHERE c.user_id = ? ORDER BY rn.created_at DESC";
            if (!$isCustomer) { $params = [$shopId]; $sql = str_replace('WHERE c.user_id = ?', 'WHERE rj.shop_id = ?', $sql); }
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'payments') {
            $params = [];
            $sql = "SELECT p.payment_id, p.repair_id, p.amount, p.payment_date, p.payment_method, p.payment_status, rj.job_number,
                           CONCAT(c.first_name, ' ', c.last_name) AS customer_name FROM payment p JOIN repair_job rj ON rj.repair_id = p.repair_id
                           JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id JOIN customer c ON c.customer_id = cp.customer_id WHERE 1=1";
            if ($isCustomer) { $params[] = $userId; $sql .= ' AND c.user_id = ?'; }
            elseif (!$isOwner) { $params[] = $shopId; $sql .= ' AND rj.shop_id = ?'; }
            $sql .= ' ORDER BY p.payment_date DESC';
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'parts') {
            $params = []; $sql = 'SELECT part_id, shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level FROM spare_part WHERE 1=1';
            if (!$isOwner) { $params[] = $shopId; $sql .= ' AND shop_id = ?'; }
            $sql .= ' ORDER BY part_name'; $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'shops') {
            if (!$isOwner) send_error('Only owners can manage branches', 403);
            $stmt = $pdo->query('SELECT shop_id, shop_name, barangay, city, address, contact_number, status FROM shop ORDER BY shop_name');
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'staff') {
            if (!$isOwner && !$isReceptionist) send_error('Only owners or receptionists can view staff', 403);
            $stmt = $pdo->query("SELECT u.user_id, u.full_name, u.username, u.shop_id, u.account_status, s.shop_name, GROUP_CONCAT(r.role_name SEPARATOR ', ') AS roles
                                FROM user u LEFT JOIN shop s ON s.shop_id = u.shop_id LEFT JOIN user_role ur ON ur.user_id = u.user_id LEFT JOIN role r ON r.role_id = ur.role_id
                                GROUP BY u.user_id ORDER BY u.full_name");
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'reports') {
            if (!can_manage()) send_error('You do not have permission to view reports', 403);
            $params = [];
            $scope = $isOwner ? '' : ' WHERE rj.shop_id = ?';
            if (!$isOwner) $params[] = $shopId;
            $jobs = $pdo->prepare("SELECT COUNT(*) total, SUM(repair_status = 'received') pending, SUM(repair_status IN ('diagnosing','repairing','testing','waiting_parts')) in_progress, SUM(repair_status IN ('ready','released')) completed FROM repair_job rj $scope");
            $jobs->execute($params); $jobSummary = $jobs->fetch();
            $payments = $pdo->prepare("SELECT COALESCE(SUM(p.amount), 0) revenue FROM payment p JOIN repair_job rj ON rj.repair_id = p.repair_id $scope");
            $payments->execute($params); $paymentSummary = $payments->fetch();
            $parts = $pdo->prepare("SELECT COUNT(*) low_stock FROM spare_part WHERE stock_quantity <= reorder_level" . ($isOwner ? '' : ' AND shop_id = ?'));
            if ($isOwner) $parts->execute(); else $parts->execute([$shopId]);
            send_json(['jobs' => $jobSummary, 'payments' => $paymentSummary, 'inventory' => $parts->fetch()]);
        }
        send_error('Unknown resource', 404);
    }

    if ($method === 'POST') {
        if ($resource === 'customers') {
            if (!$isTech && !$isReceptionist) send_error('Only technicians or receptionists can add customers', 403);
            $stmt = $pdo->prepare('INSERT INTO customer (user_id, first_name, last_name, phone_number, address) VALUES (NULL, ?, ?, ?, ?)');
            $stmt->execute([trim($input['first_name'] ?? ''), trim($input['last_name'] ?? ''), trim($input['phone_number'] ?? ''), trim($input['address'] ?? '')]); send_json(['message' => 'Customer created', 'id' => $pdo->lastInsertId()], 201);
        }
        if ($resource === 'jobs') {
            if (!$isTech && !$isReceptionist) send_error('Only technicians or receptionists can create repair jobs', 403);
            $number = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $stmt = $pdo->prepare('INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, technician_id, problem_description, diagnosis, repair_status, labor_cost) VALUES (?, ?, ?, ?, NULL, ?, NULL, "pending", 0)');
            $stmt->execute([$number, $input['shop_id'] ?: $shopId, $input['cellphone_id'], $userId, trim($input['problem_description'] ?? '')]); send_json(['message' => 'Repair job created', 'id' => $pdo->lastInsertId(), 'job_number' => $number], 201);
        }
        if ($resource === 'payments') {
            if (!$isOwner && !$isTech && !$isReceptionist && !in_array('cashier', $roles, true)) send_error('Only owners, technicians, cashiers, or receptionists can record payments', 403);
            $methodName = strtolower(trim($input['payment_method'] ?? 'online'));
            $methodName = str_replace([' ', '-'], '_', $methodName);
            if (in_array($methodName, ['gcash', 'maya', 'online_payment'], true)) $methodName = 'online';
            if (in_array($methodName, ['card', 'credit', 'debit_card'], true)) $methodName = 'credit_card';
            if (!in_array($methodName, ['cash', 'credit_card', 'online', 'bank_transfer'], true)) $methodName = 'online';
            $paymentStatus = $input['payment_status'] ?? 'completed';
            if (!in_array($paymentStatus, ['pending', 'completed', 'failed', 'refunded'], true)) $paymentStatus = 'pending';
            $jobStmt = $pdo->prepare('SELECT repair_id, customer_balance, shop_id FROM repair_job WHERE repair_id = ?'); $jobStmt->execute([(int)$input['repair_id']]); $job = $jobStmt->fetch();
            if (!$job || (!$isOwner && (int)$job['shop_id'] !== (int)$shopId)) send_error('Repair job was not found in your branch', 404);
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO payment (repair_id, amount, payment_method, payment_status) VALUES (?, ?, ?, ?)');
            $stmt->execute([$input['repair_id'], $input['amount'], $methodName, $paymentStatus]); $paymentId = $pdo->lastInsertId();
            if ($paymentStatus === 'completed') {
                $pdo->prepare('UPDATE repair_job SET customer_balance = GREATEST(0, customer_balance - ?) WHERE repair_id = ?')->execute([$input['amount'], $input['repair_id']]);
                $receipt = 'RC-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
                $pdo->prepare('INSERT INTO payment_receipt (payment_id, receipt_number, issued_by) VALUES (?, ?, ?)')->execute([$paymentId, $receipt, $userId]);
            }
            $pdo->commit(); send_json(['message' => 'Payment recorded', 'id' => $paymentId], 201);
        }
        if ($resource === 'requests') {
            if (!$isCustomer) send_error('Only customers can submit repair requests', 403);
            $customerStmt = $pdo->prepare('SELECT customer_id, phone_number FROM customer WHERE user_id = ? LIMIT 1'); $customerStmt->execute([$userId]); $customer = $customerStmt->fetch();
            if (!$customer) send_error('Customer profile not found', 404);
            $shopStmt = $pdo->query("SELECT shop_id FROM shop WHERE status = 'active' ORDER BY shop_id LIMIT 1"); $requestShopId = $shopStmt->fetchColumn();
            if (!$requestShopId) send_error('No active repair shop is available', 400);
            $pdo->beginTransaction();
            $phone = trim($input['contact_info'] ?? $customer['phone_number']);
            $pdo->prepare('UPDATE customer SET phone_number = ? WHERE customer_id = ?')->execute([$phone, $customer['customer_id']]);
            $imei = 'REQ' . date('ymdHis') . random_int(100, 999);
            $pdo->prepare('INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color) VALUES (?, ?, ?, ?, ?, ?)')->execute([$customer['customer_id'], trim($input['device_type']), trim($input['device_model']), trim($input['device_type']), $imei, 'Not specified']);
            $cellphoneId = $pdo->lastInsertId(); $number = 'RR-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $pdo->prepare('INSERT INTO repair_request (request_number, customer_id, cellphone_id, shop_id, description) VALUES (?, ?, ?, ?, ?)')->execute([$number, $customer['customer_id'], $cellphoneId, $requestShopId, trim($input['description'])]);
            $requestId = $pdo->lastInsertId(); $jobNumber = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $pdo->prepare('INSERT INTO repair_job (job_number, request_id, shop_id, cellphone_id, created_by, problem_description, repair_status, labor_cost) VALUES (?, ?, ?, ?, ?, ?, "pending", 0)')->execute([$jobNumber, $requestId, $requestShopId, $cellphoneId, $userId, trim($input['description'])]);
            $pdo->commit(); send_json(['message' => 'Repair request submitted', 'request_number' => $number, 'job_number' => $jobNumber], 201);
        }
        if ($resource === 'notes') {
            if (!$isOwner && !$isTech) send_error('Only owners and technicians can send customer updates', 403);
            $sql = 'INSERT INTO repair_note (repair_id, user_id, note_text) SELECT ?, ?, ? FROM repair_job WHERE repair_id = ?'; $params = [$input['repair_id'], $userId, trim($input['note_text']), $input['repair_id']];
            if (!$isOwner) { $sql .= ' AND shop_id = ?'; $params[] = $shopId; }
            $stmt = $pdo->prepare($sql); $stmt->execute($params); if ($stmt->rowCount() < 1) send_error('Repair job was not found in your branch', 404); send_json(['message' => 'Customer update sent'], 201);
        }
        if ($resource === 'shops') {
            if (!$isOwner) send_error('Only owners can create branches', 403);
            $stmt = $pdo->prepare('INSERT INTO shop (shop_name, barangay, city, address, contact_number, status, owner_id) VALUES (?, ?, ?, ?, ?, "active", ?)');
            $stmt->execute([$input['shop_name'], $input['barangay'] ?? '', $input['city'] ?? '', $input['address'] ?? '', $input['contact_number'] ?? '', $userId]); send_json(['message' => 'Branch created', 'id' => $pdo->lastInsertId()], 201);
        }
        if ($resource === 'staff') {
            if (!$isOwner) send_error('Only owners can create staff accounts', 403);
            $requestedRoles = $input['roles'] ?? ($input['role'] ?? 'technician');
            if (!is_array($requestedRoles)) $requestedRoles = preg_split('/\s*,\s*/', (string) $requestedRoles, -1, PREG_SPLIT_NO_EMPTY);
            $requestedRoles = array_values(array_unique(array_map('trim', $requestedRoles)));
            $allowedRoles = ['cashier', 'technician', 'receptionist', 'branch_manager'];
            if (!$requestedRoles || array_diff($requestedRoles, $allowedRoles)) send_error('Choose valid staff roles: cashier, technician, receptionist, branch_manager', 400);
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO user (shop_id, full_name, username, password_hash, account_status) VALUES (?, ?, ?, ?, "active")');
            $stmt->execute([$input['shop_id'] ?: $shopId, $input['full_name'], $input['username'], password_hash($input['password'] ?: 'password123', PASSWORD_BCRYPT)]);
            $id = $pdo->lastInsertId(); $roleStmt = $pdo->prepare('SELECT role_id FROM role WHERE role_name = ?'); $roleInsert = $pdo->prepare('INSERT INTO user_role (user_id, role_id) VALUES (?, ?)');
            foreach ($requestedRoles as $roleName) { $roleStmt->execute([$roleName]); $roleId = $roleStmt->fetchColumn(); if (!$roleId) { $pdo->rollBack(); send_error('Role is missing from the database: ' . $roleName, 400); } $roleInsert->execute([$id, $roleId]); }
            $pdo->commit(); send_json(['message' => 'Staff account created', 'id' => $id, 'roles' => $requestedRoles], 201);
        }
        send_error('Unknown resource', 404);
    }

    if ($method === 'PATCH' && $resource === 'jobs') {
        if (array_key_exists('technician_id', $input)) {
            if (!$isReceptionist && !$isOwner) send_error('Only receptionists can assign technicians', 403);
            $params = [$input['technician_id'] ?: null, $input['repair_id']]; $sql = 'UPDATE repair_job SET technician_id = ? WHERE repair_id = ?';
            if (!$isOwner) { $sql .= ' AND shop_id = ?'; $params[] = $shopId; }
            $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['message' => 'Technician assigned']);
        }
        if (!$isOwner && !$isTech) send_error('Permission denied', 403);
        $requestedStatus = $input['repair_status'] ?? 'received';
        $legacyStatusMap = ['pending' => 'received', 'in_progress' => 'repairing', 'completed' => 'ready'];
        $requestedStatus = $legacyStatusMap[$requestedStatus] ?? $requestedStatus;
        if ($isOwner && $requestedStatus !== 'released') send_error('Owners can only approve completed repairs for release', 403);
        if ($isTech && !in_array($requestedStatus, ['diagnosing', 'waiting_parts', 'repairing', 'testing', 'ready', 'cancelled', 'unrepairable'], true)) send_error('Technicians can update work progress only', 403);
        $params = [$requestedStatus]; $sql = 'UPDATE repair_job SET repair_status = ?';
        if (!empty($input['technician_id']) && ($isOwner || $isManager)) { $sql .= ', technician_id = ?'; $params[] = $input['technician_id']; }
        $params[] = $input['repair_id']; $sql .= ' WHERE repair_id = ?';
        if (!$isOwner) { $sql .= ' AND shop_id = ?'; $params[] = $shopId; }
        $stmt = $pdo->prepare($sql); $stmt->execute($params); send_json(['message' => 'Repair job updated']);
    }
    send_error('Method not allowed', 405);
} catch (PDOException $e) { if ($pdo->inTransaction()) $pdo->rollBack(); send_error('Database error: ' . $e->getMessage(), 500); }
?>
