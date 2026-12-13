<?php
// backend/api/resources.php
require_once '../helpers/response.php';
apply_cors('GET, POST, PATCH, OPTIONS');

session_start();
require_once '../config/db.php';

$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
$shopId = isset($_SESSION['shop_id']) && $_SESSION['shop_id'] !== null ? (int)$_SESSION['shop_id'] : null;
$roles  = $_SESSION['roles'] ?? [];
if (!$userId) {
    send_error('Please log in first', 401);
}

$method   = $_SERVER['REQUEST_METHOD'];
$input    = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$resource = $_GET['resource'] ?? ($input['resource'] ?? '');

$isOwner        = in_array('owner', $roles, true);
$isManager      = in_array('branch_manager', $roles, true);
$isCashier      = in_array('cashier', $roles, true);
$isReceptionist = in_array('receptionist', $roles, true);
$isTech         = in_array('technician', $roles, true);
$isCustomer     = in_array('customer', $roles, true);

$isFrontDesk = $isOwner || $isManager || $isCashier || $isReceptionist;
$canManage   = $isOwner || $isManager;

function normalize_payment_method(string $raw): string {
    $m = str_replace([' ', '-'], '_', strtolower(trim($raw)));
    if (in_array($m, ['gcash', 'maya', 'online_payment'], true)) return 'online';
    if (in_array($m, ['card', 'credit', 'debit_card'], true)) return 'credit_card';
    if (in_array($m, ['cash', 'credit_card', 'online', 'bank_transfer'], true)) return $m;
    return 'online';
}

try {
    // =========================================================================
    // GET REQUESTS
    // =========================================================================
    if ($method === 'GET') {
        if ($resource === 'profile') {
            $stmt = $pdo->prepare("
                SELECT u.user_id, u.full_name, u.username, u.email, u.shop_id, u.account_status,
                       s.shop_name, GROUP_CONCAT(r.role_name ORDER BY r.role_name SEPARATOR ', ') AS roles
                FROM user u
                LEFT JOIN shop s ON s.shop_id = u.shop_id
                LEFT JOIN user_role ur ON ur.user_id = u.user_id
                LEFT JOIN role r ON r.role_id = ur.role_id
                WHERE u.user_id = ?
                GROUP BY u.user_id, u.full_name, u.username, u.email, u.shop_id, u.account_status, s.shop_name
            ");
            $stmt->execute([$userId]);
            send_json(['profile' => $stmt->fetch()]);
        }

        if ($resource === 'customers') {
            $phoneLookup = trim($_GET['phone'] ?? '');
            if ($phoneLookup !== '') {
                if (!$isFrontDesk && !$isTech) {
                    send_error('Permission denied', 403);
                }
                $stmt = $pdo->prepare('SELECT customer_id, first_name, last_name, phone_number, address FROM customer WHERE phone_number = ? LIMIT 1');
                $stmt->execute([$phoneLookup]);
                send_json(['customer' => $stmt->fetch() ?: null]);
            }

            $params = [];
            $sql = "
                SELECT c.customer_id, c.first_name, c.last_name, c.phone_number, c.address,
                       COUNT(DISTINCT rj.repair_id) AS repair_count
                FROM customer c
                LEFT JOIN cellphone cp ON cp.customer_id = c.customer_id
                LEFT JOIN repair_job rj ON rj.cellphone_id = cp.cellphone_id
            ";
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' WHERE c.user_id = ?';
            }
            $sql .= ' GROUP BY c.customer_id, c.first_name, c.last_name, c.phone_number, c.address ORDER BY c.last_name, c.first_name';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'devices') {
            $params = [];
            $sql = "
                SELECT cp.cellphone_id, cp.brand, cp.model, cp.device_type, cp.imei, cp.color,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       COUNT(DISTINCT rj.repair_id) AS repair_count,
                       MAX(rj.date_received) AS last_repair_date
                FROM cellphone cp
                JOIN customer c ON c.customer_id = cp.customer_id
                LEFT JOIN repair_job rj ON rj.cellphone_id = cp.cellphone_id
                WHERE 1=1
            ";
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' AND c.user_id = ?';
            } elseif (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND rj.shop_id = ?';
            }
            $sql .= ' GROUP BY cp.cellphone_id, cp.brand, cp.model, cp.device_type, cp.imei, cp.color, c.first_name, c.last_name ORDER BY last_repair_date DESC, cp.cellphone_id DESC';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'jobs') {
            $params = [];
            $sql = "
                SELECT rj.repair_id, rj.job_number, rj.request_id, rj.shop_id, rj.cellphone_id,
                       rj.repair_status, rj.problem_description, rj.diagnosis, rj.labor_cost,
                       rj.quotation_amount, rj.diagnostic_fee, rj.customer_balance,
                       rj.date_received, rj.pickup_date, rj.date_completed, rj.date_released,
                       rj.warranty_days, rj.warranty_expires_at, rj.warranty_source_repair_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       c.phone_number AS customer_phone,
                       cp.brand, cp.model, cp.device_type, cp.imei, cp.color,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name,
                       rj.technician_id, COALESCE(u.full_name, 'Unassigned') AS technician_name,
                       ri.claim_stub_number, ri.accessories, ri.damage_description
                FROM repair_job rj
                JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                JOIN shop s ON s.shop_id = rj.shop_id
                LEFT JOIN user u ON u.user_id = rj.technician_id
                LEFT JOIN repair_intake ri ON ri.repair_id = rj.repair_id
                WHERE 1=1
            ";
            if ($isTech && !$isFrontDesk) {
                $params[] = $userId;
                $sql .= ' AND rj.technician_id = ?';
            } elseif ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' AND c.user_id = ?';
            } elseif (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND rj.shop_id = ?';
            }
            $sql .= ' ORDER BY rj.date_received DESC';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'job_detail') {
            $repairId = (int)($_GET['repair_id'] ?? 0);
            if ($repairId < 1) {
                send_error('Valid repair_id is required', 400);
            }
            $stmt = $pdo->prepare("
                SELECT rj.*, c.customer_id, c.user_id AS customer_user_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       c.phone_number AS customer_phone, c.address AS customer_address,
                       cp.brand, cp.model, cp.device_type, cp.imei, cp.color,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name, s.address AS shop_address, s.contact_number AS shop_contact,
                       COALESCE(t.full_name, 'Unassigned') AS technician_name,
                       COALESCE(cb.full_name, 'System') AS created_by_name,
                       ri.claim_stub_number, ri.accessories, ri.damage_description,
                       ri.alternate_contact, ri.estimated_pickup_date
                FROM repair_job rj
                JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                JOIN shop s ON s.shop_id = rj.shop_id
                LEFT JOIN user t ON t.user_id = rj.technician_id
                LEFT JOIN user cb ON cb.user_id = rj.created_by
                LEFT JOIN repair_intake ri ON ri.repair_id = rj.repair_id
                WHERE rj.repair_id = ?
                LIMIT 1
            ");
            $stmt->execute([$repairId]);
            $job = $stmt->fetch();
            if (!$job) {
                send_error('Repair job not found', 404);
            }

            if ($isCustomer && !$isFrontDesk && !$isTech) {
                if ((int)$job['customer_user_id'] !== $userId) {
                    send_error('You do not have permission to view this repair', 403);
                }
            } elseif (!$isOwner && (int)$job['shop_id'] !== (int)$shopId) {
                send_error('This repair belongs to another branch', 403);
            }

            // Never send passcode hash to browser
            unset($job['phone_passcode_hash']);

            $quotes = $pdo->prepare('SELECT rq.*, u.full_name AS created_by_name FROM repair_quote rq LEFT JOIN user u ON u.user_id = rq.created_by WHERE rq.repair_id = ? ORDER BY rq.quote_id DESC');
            $quotes->execute([$repairId]);

            $history = $pdo->prepare('SELECT h.*, COALESCE(u.full_name, "System") AS changed_by_name FROM repair_status_history h LEFT JOIN user u ON u.user_id = h.changed_by WHERE h.repair_id = ? ORDER BY h.changed_at DESC, h.history_id DESC');
            $history->execute([$repairId]);

            $parts = $pdo->prepare('SELECT rp.*, sp.part_name, sp.compatible_model FROM repair_part rp JOIN spare_part sp ON sp.part_id = rp.part_id WHERE rp.repair_id = ?');
            $parts->execute([$repairId]);

            $reservations = $pdo->prepare('SELECT pr.*, sp.part_name FROM part_reservation pr JOIN spare_part sp ON sp.part_id = pr.part_id WHERE pr.repair_id = ? ORDER BY pr.reservation_id DESC');
            $reservations->execute([$repairId]);

            $payments = $pdo->prepare('SELECT p.*, r.receipt_number, r.issued_at FROM payment p LEFT JOIN payment_receipt r ON r.payment_id = p.payment_id WHERE p.repair_id = ? ORDER BY p.payment_date DESC');
            $payments->execute([$repairId]);

            $notes = $pdo->prepare('SELECT rn.*, u.full_name AS author FROM repair_note rn JOIN user u ON u.user_id = rn.user_id WHERE rn.repair_id = ? ORDER BY rn.created_at DESC');
            $notes->execute([$repairId]);

            send_json([
                'job'          => $job,
                'quotes'       => $quotes->fetchAll(),
                'history'      => $history->fetchAll(),
                'parts'        => $parts->fetchAll(),
                'reservations' => $reservations->fetchAll(),
                'payments'     => $payments->fetchAll(),
                'notes'        => $notes->fetchAll(),
            ]);
        }

        if ($resource === 'requests') {
            $params = [];
            $sql = "
                SELECT rr.request_id, rr.request_number, rr.description, rr.request_date, rr.status,
                       rr.shop_id, rr.alternate_contact, rr.accessories, rr.estimated_pickup_date,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       c.phone_number AS customer_phone,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name,
                       rj.repair_id, rj.job_number, rj.repair_status
                FROM repair_request rr
                JOIN customer c ON c.customer_id = rr.customer_id
                JOIN cellphone cp ON cp.cellphone_id = rr.cellphone_id
                JOIN shop s ON s.shop_id = rr.shop_id
                LEFT JOIN repair_job rj ON rj.request_id = rr.request_id
                WHERE 1=1
            ";
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' AND c.user_id = ?';
            } elseif (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND rr.shop_id = ?';
            }
            $sql .= ' ORDER BY rr.request_date DESC';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'notes') {
            $params = [];
            $sql = "
                SELECT rn.note_id, rn.repair_id, rj.job_number, rn.note_text, rn.created_at, u.full_name AS author
                FROM repair_note rn
                JOIN user u ON u.user_id = rn.user_id
                JOIN repair_job rj ON rj.repair_id = rn.repair_id
                JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                WHERE 1=1
            ";
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' AND c.user_id = ?';
            } elseif (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND rj.shop_id = ?';
            }
            $sql .= ' ORDER BY rn.created_at DESC LIMIT 50';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'payments') {
            $params = [];
            $sql = "
                SELECT p.payment_id, p.repair_id, p.amount, p.payment_date, p.payment_method, p.payment_status,
                       rj.job_number, rj.customer_balance, rj.repair_status,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name,
                       pr.receipt_number, pr.issued_at
                FROM payment p
                JOIN repair_job rj ON rj.repair_id = p.repair_id
                JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                JOIN shop s ON s.shop_id = rj.shop_id
                LEFT JOIN payment_receipt pr ON pr.payment_id = p.payment_id
                WHERE 1=1
            ";
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                $params[] = $userId;
                $sql .= ' AND c.user_id = ?';
            } elseif (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND rj.shop_id = ?';
            }
            $sql .= ' ORDER BY p.payment_date DESC';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'parts') {
            if ($isCustomer && !$isFrontDesk && !$isTech) {
                send_error('Permission denied', 403);
            }
            $params = [];
            $sql = "
                SELECT sp.part_id, sp.shop_id, sp.part_name, sp.compatible_model,
                       sp.stock_quantity, sp.unit_price, sp.reorder_level,
                       s.shop_name,
                       COALESCE((
                           SELECT SUM(pr.quantity_reserved - pr.quantity_used)
                           FROM part_reservation pr
                           WHERE pr.part_id = sp.part_id AND pr.status = 'reserved'
                       ), 0) AS reserved_quantity
                FROM spare_part sp
                JOIN shop s ON s.shop_id = sp.shop_id
                WHERE 1=1
            ";
            if (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND sp.shop_id = ?';
            }
            $sql .= ' ORDER BY s.shop_name, sp.part_name';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'shops') {
            if ($isOwner) {
                $stmt = $pdo->query('SELECT shop_id, shop_name, barangay, city, address, contact_number, status FROM shop ORDER BY shop_name');
            } else {
                $stmt = $pdo->query("SELECT shop_id, shop_name, barangay, city, address, contact_number, status FROM shop WHERE status = 'active' ORDER BY shop_name");
            }
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'staff') {
            if (!$isFrontDesk) {
                send_error('Only owners, branch managers, cashiers, or receptionists can view staff', 403);
            }
            $params = [];
            $sql = "
                SELECT u.user_id, u.full_name, u.username, u.email, u.shop_id, u.account_status,
                       s.shop_name, GROUP_CONCAT(r.role_name ORDER BY r.role_name SEPARATOR ', ') AS roles
                FROM user u
                LEFT JOIN shop s ON s.shop_id = u.shop_id
                LEFT JOIN user_role ur ON ur.user_id = u.user_id
                LEFT JOIN role r ON r.role_id = ur.role_id
                WHERE NOT EXISTS (
                    SELECT 1 FROM user_role urc
                    JOIN role rc ON rc.role_id = urc.role_id
                    WHERE urc.user_id = u.user_id AND rc.role_name = 'customer'
                )
            ";
            if (!$isOwner) {
                $params[] = $shopId;
                $sql .= ' AND u.shop_id = ?';
            }
            $sql .= ' GROUP BY u.user_id, u.full_name, u.username, u.email, u.shop_id, u.account_status, s.shop_name ORDER BY u.full_name';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(['items' => $stmt->fetchAll()]);
        }

        if ($resource === 'warranty_claims') {
            if (!$isFrontDesk) {
                send_error('Permission denied', 403);
            }
            $params = [];
            $scopeSql = '';
            if (!$isOwner) {
                $params[] = $shopId;
                $scopeSql = ' AND orig.shop_id = ?';
            }

            $claimsStmt = $pdo->prepare("
                SELECT wc.claim_id, wc.original_repair_id, wc.warranty_repair_id, wc.claim_reason, wc.status, wc.created_at,
                       orig.job_number AS original_job_number,
                       wjob.job_number AS warranty_job_number, wjob.repair_status AS warranty_job_status,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name
                FROM warranty_claim wc
                JOIN repair_job orig ON orig.repair_id = wc.original_repair_id
                LEFT JOIN repair_job wjob ON wjob.repair_id = wc.warranty_repair_id
                JOIN cellphone cp ON cp.cellphone_id = orig.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                JOIN shop s ON s.shop_id = orig.shop_id
                WHERE 1=1 $scopeSql
                ORDER BY wc.created_at DESC
            ");
            $claimsStmt->execute($params);

            $eligibleStmt = $pdo->prepare("
                SELECT orig.repair_id, orig.job_number, orig.warranty_expires_at, orig.shop_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
                       TRIM(CONCAT(cp.brand, ' ', cp.model)) AS device_name,
                       s.shop_name
                FROM repair_job orig
                JOIN cellphone cp ON cp.cellphone_id = orig.cellphone_id
                JOIN customer c ON c.customer_id = cp.customer_id
                JOIN shop s ON s.shop_id = orig.shop_id
                WHERE orig.repair_status = 'released'
                  AND orig.warranty_expires_at IS NOT NULL
                  AND orig.warranty_expires_at >= CURDATE()
                  $scopeSql
                ORDER BY orig.date_released DESC
            ");
            $eligibleStmt->execute($params);

            send_json([
                'claims'        => $claimsStmt->fetchAll(),
                'eligible_jobs' => $eligibleStmt->fetchAll(),
            ]);
        }

        if ($resource === 'reports') {
            if (!$canManage) {
                send_error('You do not have permission to view reports', 403);
            }
            $params = [];
            $scope  = $isOwner ? '' : ' WHERE rj.shop_id = ?';
            if (!$isOwner) $params[] = $shopId;

            $jobs = $pdo->prepare("
                SELECT COUNT(*) AS total,
                       SUM(repair_status IN ('received','waiting_approval')) AS pending,
                       SUM(repair_status IN ('diagnosing','waiting_parts','repairing','testing')) AS in_progress,
                       SUM(repair_status IN ('ready','released')) AS completed,
                       SUM(repair_status IN ('cancelled','unrepairable')) AS cancelled
                FROM repair_job rj $scope
            ");
            $jobs->execute($params);
            $jobSummary = $jobs->fetch();

            $payWhere = $isOwner ? " WHERE p.payment_status = 'completed'" : " WHERE p.payment_status = 'completed' AND rj.shop_id = ?";
            $payments = $pdo->prepare("SELECT COALESCE(SUM(p.amount), 0) AS revenue FROM payment p JOIN repair_job rj ON rj.repair_id = p.repair_id $payWhere");
            $payments->execute($params);
            $paymentSummary = $payments->fetch();

            $balStmt = $pdo->prepare("SELECT COALESCE(SUM(customer_balance), 0) AS outstanding_balance FROM repair_job rj $scope");
            $balStmt->execute($params);
            $paymentSummary['outstanding_balance'] = $balStmt->fetchColumn();

            $parts = $pdo->prepare('SELECT COUNT(*) AS low_stock FROM spare_part WHERE stock_quantity <= reorder_level' . ($isOwner ? '' : ' AND shop_id = ?'));
            if ($isOwner) $parts->execute(); else $parts->execute([$shopId]);

            send_json([
                'jobs'      => $jobSummary,
                'payments'  => $paymentSummary,
                'inventory' => $parts->fetch(),
            ]);
        }

        send_error('Unknown resource', 404);
    }

    // =========================================================================
    // POST REQUESTS
    // =========================================================================
    if ($method === 'POST') {
        if ($resource === 'customers') {
            if (!$isFrontDesk && !$isTech) {
                send_error('Only shop staff can add customers', 403);
            }
            $first = trim($input['first_name'] ?? '');
            $last  = trim($input['last_name'] ?? '');
            $phone = trim($input['phone_number'] ?? '');
            $addr  = trim($input['address'] ?? '');
            if ($first === '' || $last === '' || $phone === '') {
                send_error('First name, last name, and mobile number are required', 400);
            }
            $stmt = $pdo->prepare('INSERT INTO customer (user_id, first_name, last_name, phone_number, address) VALUES (NULL, ?, ?, ?, ?)');
            $stmt->execute([$first, $last, $phone, $addr]);
            $id = (int)$pdo->lastInsertId();
            log_activity($pdo, $userId, 'create_customer', 'customer', $id);
            send_json(['message' => 'Customer created', 'id' => $id], 201);
        }

        if ($resource === 'jobs') {
            if (!$isFrontDesk && !$isTech) {
                send_error('Only shop staff can create repair jobs', 403);
            }
            $targetShop = $isOwner ? (int)($input['shop_id'] ?? $shopId) : (int)$shopId;
            if (!$targetShop) {
                send_error('A branch is required', 400);
            }
            $cellphoneId = (int)($input['cellphone_id'] ?? 0);
            $problem     = trim($input['problem_description'] ?? '');
            if (!$cellphoneId || $problem === '') {
                send_error('Device and problem description are required', 400);
            }
            $number = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, technician_id, problem_description, diagnosis, repair_status, labor_cost) VALUES (?, ?, ?, ?, NULL, ?, NULL, "received", 0)');
            $stmt->execute([$number, $targetShop, $cellphoneId, $userId, $problem]);
            $repairId = (int)$pdo->lastInsertId();
            $pdo->prepare('INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note) VALUES (?, "new", "received", ?, "Job created")')
                ->execute([$repairId, $userId]);
            $pdo->commit();
            log_activity($pdo, $userId, 'create_job', 'repair_job', $repairId);
            send_json(['message' => 'Repair job created', 'id' => $repairId, 'job_number' => $number], 201);
        }

        if ($resource === 'payments') {
            if (!$isFrontDesk && !$isTech) {
                send_error('Only authorized staff can record payments', 403);
            }
            $repairId = (int)($input['repair_id'] ?? 0);
            $amount   = (float)($input['amount'] ?? 0);
            if ($repairId < 1 || $amount <= 0) {
                send_error('Valid repair job and positive amount are required', 400);
            }
            $methodName    = normalize_payment_method((string)($input['payment_method'] ?? 'cash'));
            $paymentStatus = $input['payment_status'] ?? 'completed';
            if (!in_array($paymentStatus, ['pending', 'completed', 'failed', 'refunded'], true)) {
                $paymentStatus = 'completed';
            }

            $jobStmt = $pdo->prepare('SELECT repair_id, customer_balance, shop_id FROM repair_job WHERE repair_id = ?');
            $jobStmt->execute([$repairId]);
            $job = $jobStmt->fetch();
            if (!$job || (!$isOwner && (int)$job['shop_id'] !== (int)$shopId)) {
                send_error('Repair job was not found in your branch', 404);
            }

            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO payment (repair_id, amount, payment_method, payment_status) VALUES (?, ?, ?, ?)');
            $stmt->execute([$repairId, $amount, $methodName, $paymentStatus]);
            $paymentId = (int)$pdo->lastInsertId();

            $receiptNumber = null;
            if ($paymentStatus === 'completed') {
                $pdo->prepare('UPDATE repair_job SET customer_balance = GREATEST(0, customer_balance - ?) WHERE repair_id = ?')
                    ->execute([$amount, $repairId]);
                $receiptNumber = 'RC-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
                $pdo->prepare('INSERT INTO payment_receipt (payment_id, receipt_number, issued_by) VALUES (?, ?, ?)')
                    ->execute([$paymentId, $receiptNumber, $userId]);
            }
            $pdo->commit();
            log_activity($pdo, $userId, 'record_payment', 'payment', $paymentId);
            send_json([
                'message'        => $paymentStatus === 'completed' ? 'Payment recorded and receipt issued' : 'Payment instruction sent to customer',
                'id'             => $paymentId,
                'receipt_number' => $receiptNumber,
            ], 201);
        }

        if ($resource === 'requests') {
            if (!$isCustomer) {
                send_error('Only customers can submit repair requests', 403);
            }
            $customerStmt = $pdo->prepare('SELECT customer_id, phone_number FROM customer WHERE user_id = ? LIMIT 1');
            $customerStmt->execute([$userId]);
            $customer = $customerStmt->fetch();
            if (!$customer) {
                send_error('Customer profile not found', 404);
            }

            $requestedShopId = (int)($input['shop_id'] ?? 0);
            if ($requestedShopId > 0) {
                $shopCheck = $pdo->prepare("SELECT shop_id FROM shop WHERE shop_id = ? AND status = 'active' LIMIT 1");
                $shopCheck->execute([$requestedShopId]);
                $requestShopId = $shopCheck->fetchColumn();
            } else {
                $requestShopId = $pdo->query("SELECT shop_id FROM shop WHERE status = 'active' ORDER BY shop_id LIMIT 1")->fetchColumn();
            }
            if (!$requestShopId) {
                send_error('No active repair shop branch is available', 400);
            }

            $deviceType  = trim($input['device_type'] ?? 'Smartphone');
            $brand       = trim($input['brand'] ?? '') ?: $deviceType;
            $deviceModel = trim($input['device_model'] ?? '');
            $description = trim($input['description'] ?? '');
            if ($deviceModel === '' || $description === '') {
                send_error('Device model and issue description are required', 400);
            }

            $pdo->beginTransaction();
            $phone = trim($input['contact_info'] ?? $customer['phone_number']);
            if ($phone !== '') {
                $pdo->prepare('UPDATE customer SET phone_number = ? WHERE customer_id = ?')->execute([$phone, $customer['customer_id']]);
            }

            $imei = 'REQ' . date('ymdHis') . random_int(100, 999);
            $pdo->prepare('INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$customer['customer_id'], $brand, $deviceModel, $deviceType, $imei, trim($input['color'] ?? 'Not specified')]);
            $cellphoneId = (int)$pdo->lastInsertId();

            $number = 'RR-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $pdo->prepare('INSERT INTO repair_request (request_number, customer_id, cellphone_id, shop_id, description) VALUES (?, ?, ?, ?, ?)')
                ->execute([$number, $customer['customer_id'], $cellphoneId, $requestShopId, $description]);
            $requestId = (int)$pdo->lastInsertId();

            $jobNumber = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $pdo->prepare('INSERT INTO repair_job (job_number, request_id, shop_id, cellphone_id, created_by, problem_description, repair_status, labor_cost) VALUES (?, ?, ?, ?, ?, ?, "received", 0)')
                ->execute([$jobNumber, $requestId, $requestShopId, $cellphoneId, $userId, $description]);
            $repairId = (int)$pdo->lastInsertId();

            $pdo->prepare('INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note) VALUES (?, "new", "received", ?, "Customer submitted repair request")')
                ->execute([$repairId, $userId]);

            $pdo->commit();
            log_activity($pdo, $userId, 'submit_request', 'repair_request', $requestId);
            send_json([
                'message'        => 'Repair request submitted',
                'request_number' => $number,
                'job_number'     => $jobNumber,
            ], 201);
        }

        if ($resource === 'parts') {
            if (!$isFrontDesk) {
                send_error('Only owners, managers, or cashiers can add spare parts', 403);
            }
            $targetShop = $isOwner ? (int)($input['shop_id'] ?? $shopId) : (int)$shopId;
            $partName   = trim($input['part_name'] ?? '');
            $model      = trim($input['compatible_model'] ?? '');
            $qty        = max(0, (int)($input['stock_quantity'] ?? 0));
            $price      = max(0, (float)($input['unit_price'] ?? 0));
            $reorder    = max(0, (int)($input['reorder_level'] ?? 5));
            if (!$targetShop || $partName === '' || $model === '') {
                send_error('Branch, part name, and compatible model are required', 400);
            }
            $stmt = $pdo->prepare('INSERT INTO spare_part (shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES (?, ?, ?, ?, ?, ?)');
            $stmt->execute([$targetShop, $partName, $model, $qty, $price, $reorder]);
            $partId = (int)$pdo->lastInsertId();
            log_activity($pdo, $userId, 'create_part', 'spare_part', $partId);
            send_json(['message' => 'Spare part added to inventory', 'id' => $partId], 201);
        }

        if ($resource === 'notes') {
            if (!$isFrontDesk && !$isTech) {
                send_error('Only shop staff can send customer updates', 403);
            }
            $repairId = (int)($input['repair_id'] ?? 0);
            $noteText = trim($input['note_text'] ?? '');
            if ($repairId < 1 || $noteText === '') {
                send_error('Repair job and note text are required', 400);
            }
            $sql    = 'INSERT INTO repair_note (repair_id, user_id, note_text) SELECT ?, ?, ? FROM repair_job WHERE repair_id = ?';
            $params = [$repairId, $userId, $noteText, $repairId];
            if (!$isOwner) {
                $sql .= ' AND shop_id = ?';
                $params[] = $shopId;
            }
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            if ($stmt->rowCount() < 1) {
                send_error('Repair job was not found in your branch', 404);
            }
            send_json(['message' => 'Customer update sent'], 201);
        }

        if ($resource === 'shops') {
            if (!$isOwner) {
                send_error('Only owners can create branches', 403);
            }
            $shopName = trim($input['shop_name'] ?? '');
            if ($shopName === '') {
                send_error('Branch name is required', 400);
            }
            $stmt = $pdo->prepare('INSERT INTO shop (shop_name, barangay, city, address, contact_number, status, owner_id) VALUES (?, ?, ?, ?, ?, "active", ?)');
            $stmt->execute([
                $shopName,
                trim($input['barangay'] ?? ''),
                trim($input['city'] ?? ''),
                trim($input['address'] ?? ''),
                trim($input['contact_number'] ?? ''),
                $userId,
            ]);
            $id = (int)$pdo->lastInsertId();
            log_activity($pdo, $userId, 'create_branch', 'shop', $id);
            send_json(['message' => 'Branch created', 'id' => $id], 201);
        }

        if ($resource === 'staff') {
            if (!$isOwner) {
                send_error('Only owners can create staff accounts', 403);
            }
            $fullName = trim($input['full_name'] ?? '');
            $username = trim($input['username'] ?? '');
            $email    = strtolower(trim($input['email'] ?? ''));
            $password = $input['password'] ?? '';
            if ($fullName === '' || $username === '') {
                send_error('Full name and username are required', 400);
            }
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                send_error('Please provide a valid email address', 400);
            }

            $requestedRoles = $input['roles'] ?? ($input['role'] ?? 'technician');
            if (!is_array($requestedRoles)) {
                $requestedRoles = preg_split('/\s*,\s*/', (string)$requestedRoles, -1, PREG_SPLIT_NO_EMPTY);
            }
            $requestedRoles = array_values(array_unique(array_map('trim', $requestedRoles)));
            $allowedRoles   = ['cashier', 'technician', 'receptionist', 'branch_manager'];
            if (!$requestedRoles || array_diff($requestedRoles, $allowedRoles)) {
                send_error('Choose valid staff roles: branch_manager, cashier, technician, receptionist', 400);
            }

            $targetShop = !empty($input['shop_id']) ? (int)$input['shop_id'] : $shopId;

            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO user (shop_id, full_name, username, email, password_hash, account_status) VALUES (?, ?, ?, ?, ?, "active")');
            $stmt->execute([
                $targetShop,
                $fullName,
                $username,
                $email !== '' ? $email : null,
                password_hash($password ?: 'password123', PASSWORD_BCRYPT),
            ]);
            $id = (int)$pdo->lastInsertId();

            $roleStmt   = $pdo->prepare('SELECT role_id FROM role WHERE role_name = ?');
            $roleInsert = $pdo->prepare('INSERT INTO user_role (user_id, role_id) VALUES (?, ?)');
            foreach ($requestedRoles as $roleName) {
                $roleStmt->execute([$roleName]);
                $roleId = $roleStmt->fetchColumn();
                if (!$roleId) {
                    $pdo->rollBack();
                    send_error('Role is missing from the database: ' . $roleName, 400);
                }
                $roleInsert->execute([$id, $roleId]);
            }
            $pdo->commit();
            log_activity($pdo, $userId, 'create_staff', 'user', $id);
            send_json(['message' => 'Staff account created', 'id' => $id, 'roles' => $requestedRoles], 201);
        }

        send_error('Unknown resource', 404);
    }

    // =========================================================================
    // PATCH REQUESTS
    // =========================================================================
    if ($method === 'PATCH') {
        if ($resource === 'jobs') {
            if (array_key_exists('technician_id', $input)) {
                if (!$isFrontDesk) {
                    send_error('Only owners, managers, cashiers, or receptionists can assign technicians', 403);
                }
                $repairId = (int)($input['repair_id'] ?? 0);
                $techId   = !empty($input['technician_id']) ? (int)$input['technician_id'] : null;

                $jobStmt = $pdo->prepare('SELECT repair_id, shop_id FROM repair_job WHERE repair_id = ?');
                $jobStmt->execute([$repairId]);
                $job = $jobStmt->fetch();
                if (!$job || (!$isOwner && (int)$job['shop_id'] !== (int)$shopId)) {
                    send_error('Repair job was not found in your branch', 404);
                }

                if ($techId !== null) {
                    $techStmt = $pdo->prepare("
                        SELECT u.user_id, u.shop_id
                        FROM user u
                        JOIN user_role ur ON ur.user_id = u.user_id
                        JOIN role r ON r.role_id = ur.role_id
                        WHERE u.user_id = ? AND r.role_name = 'technician' AND u.account_status = 'active'
                        LIMIT 1
                    ");
                    $techStmt->execute([$techId]);
                    $tech = $techStmt->fetch();
                    if (!$tech) {
                        send_error('Selected user is not an active technician', 400);
                    }
                    if (!$isOwner && (int)$tech['shop_id'] !== (int)$job['shop_id']) {
                        send_error('Technician must belong to the same branch', 403);
                    }
                }

                $pdo->prepare('UPDATE repair_job SET technician_id = ? WHERE repair_id = ?')->execute([$techId, $repairId]);
                log_activity($pdo, $userId, 'assign_technician', 'repair_job', $repairId);
                send_json(['message' => 'Technician assigned']);
            }
            send_error('Use workflow.php?action=status to update repair statuses', 400);
        }

        if ($resource === 'payments') {
            if (!$isFrontDesk) {
                send_error('Only authorized staff can update payments', 403);
            }
            $paymentId = (int)($input['payment_id'] ?? 0);
            $newStatus = $input['payment_status'] ?? 'completed';
            if ($paymentId < 1 || !in_array($newStatus, ['completed', 'failed', 'refunded'], true)) {
                send_error('Valid payment ID and status are required', 400);
            }

            $stmt = $pdo->prepare('SELECT p.*, rj.shop_id FROM payment p JOIN repair_job rj ON rj.repair_id = p.repair_id WHERE p.payment_id = ?');
            $stmt->execute([$paymentId]);
            $payment = $stmt->fetch();
            if (!$payment || (!$isOwner && (int)$payment['shop_id'] !== (int)$shopId)) {
                send_error('Payment was not found in your branch', 404);
            }

            $pdo->beginTransaction();
            $pdo->prepare('UPDATE payment SET payment_status = ? WHERE payment_id = ?')->execute([$newStatus, $paymentId]);

            $receiptNumber = null;
            if ($payment['payment_status'] !== 'completed' && $newStatus === 'completed') {
                $pdo->prepare('UPDATE repair_job SET customer_balance = GREATEST(0, customer_balance - ?) WHERE repair_id = ?')
                    ->execute([$payment['amount'], $payment['repair_id']]);
                $existingReceipt = $pdo->prepare('SELECT receipt_number FROM payment_receipt WHERE payment_id = ?');
                $existingReceipt->execute([$paymentId]);
                $receiptNumber = $existingReceipt->fetchColumn();
                if (!$receiptNumber) {
                    $receiptNumber = 'RC-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
                    $pdo->prepare('INSERT INTO payment_receipt (payment_id, receipt_number, issued_by) VALUES (?, ?, ?)')
                        ->execute([$paymentId, $receiptNumber, $userId]);
                }
            } elseif ($payment['payment_status'] === 'completed' && $newStatus === 'refunded') {
                $pdo->prepare('UPDATE repair_job SET customer_balance = customer_balance + ? WHERE repair_id = ?')
                    ->execute([$payment['amount'], $payment['repair_id']]);
            }
            $pdo->commit();
            log_activity($pdo, $userId, 'update_payment_' . $newStatus, 'payment', $paymentId);
            send_json(['message' => 'Payment marked as ' . $newStatus, 'receipt_number' => $receiptNumber]);
        }

        if ($resource === 'requests') {
            if (!$isFrontDesk) {
                send_error('Only shop staff can review repair requests', 403);
            }
            $requestId = (int)($input['request_id'] ?? 0);
            $newStatus = $input['status'] ?? '';
            if ($requestId < 1 || !in_array($newStatus, ['approved', 'declined', 'cancelled'], true)) {
                send_error('Valid request ID and decision (approved, declined, cancelled) are required', 400);
            }
            $reqStmt = $pdo->prepare('SELECT * FROM repair_request WHERE request_id = ?');
            $reqStmt->execute([$requestId]);
            $req = $reqStmt->fetch();
            if (!$req || (!$isOwner && (int)$req['shop_id'] !== (int)$shopId)) {
                send_error('Repair request was not found in your branch', 404);
            }

            $pdo->beginTransaction();
            $pdo->prepare('UPDATE repair_request SET status = ? WHERE request_id = ?')->execute([$newStatus, $requestId]);
            if (in_array($newStatus, ['declined', 'cancelled'], true)) {
                $pdo->prepare('UPDATE repair_job SET repair_status = "cancelled" WHERE request_id = ? AND repair_status = "received"')
                    ->execute([$requestId]);
            }
            $pdo->commit();
            log_activity($pdo, $userId, 'review_request_' . $newStatus, 'repair_request', $requestId);
            send_json(['message' => 'Request marked as ' . $newStatus]);
        }

        if ($resource === 'parts') {
            if (!$isFrontDesk) {
                send_error('Only owners, managers, or cashiers can update inventory', 403);
            }
            $partId = (int)($input['part_id'] ?? 0);
            $partStmt = $pdo->prepare('SELECT * FROM spare_part WHERE part_id = ?');
            $partStmt->execute([$partId]);
            $part = $partStmt->fetch();
            if (!$part || (!$isOwner && (int)$part['shop_id'] !== (int)$shopId)) {
                send_error('Part not found in your branch', 404);
            }
            $addStock     = (int)($input['add_stock'] ?? 0);
            $newStock     = array_key_exists('stock_quantity', $input) ? max(0, (int)$input['stock_quantity']) : max(0, (int)$part['stock_quantity'] + $addStock);
            $newPrice     = array_key_exists('unit_price', $input) ? max(0, (float)$input['unit_price']) : (float)$part['unit_price'];
            $newReorder   = array_key_exists('reorder_level', $input) ? max(0, (int)$input['reorder_level']) : (int)$part['reorder_level'];

            $pdo->prepare('UPDATE spare_part SET stock_quantity = ?, unit_price = ?, reorder_level = ? WHERE part_id = ?')
                ->execute([$newStock, $newPrice, $newReorder, $partId]);
            log_activity($pdo, $userId, 'update_part_stock', 'spare_part', $partId);
            send_json(['message' => 'Inventory updated', 'stock_quantity' => $newStock]);
        }

        if ($resource === 'shops') {
            if (!$isOwner) {
                send_error('Only owners can update branches', 403);
            }
            $targetShop = (int)($input['shop_id'] ?? 0);
            $newStatus  = $input['status'] ?? '';
            if ($targetShop < 1 || !in_array($newStatus, ['active', 'inactive'], true)) {
                send_error('Valid shop_id and status (active/inactive) are required', 400);
            }
            $pdo->prepare('UPDATE shop SET status = ? WHERE shop_id = ?')->execute([$newStatus, $targetShop]);
            log_activity($pdo, $userId, 'update_branch_' . $newStatus, 'shop', $targetShop);
            send_json(['message' => 'Branch status updated']);
        }

        if ($resource === 'staff') {
            if (!$isOwner) {
                send_error('Only owners can manage staff accounts', 403);
            }
            $targetUserId = (int)($input['user_id'] ?? 0);
            if ($targetUserId < 1) {
                send_error('Valid staff user_id is required', 400);
            }
            if ($targetUserId === $userId && isset($input['account_status']) && $input['account_status'] !== 'active') {
                send_error('You cannot disable your own owner account', 400);
            }

            $fields = [];
            $params = [];
            if (isset($input['account_status']) && in_array($input['account_status'], ['active', 'disabled', 'pending'], true)) {
                $fields[] = 'account_status = ?';
                $params[] = $input['account_status'];
            }
            if (!empty($input['new_password'])) {
                if (strlen($input['new_password']) < 8) {
                    send_error('New password must be at least 8 characters', 400);
                }
                $fields[] = 'password_hash = ?';
                $params[] = password_hash($input['new_password'], PASSWORD_BCRYPT);
            }
            if (array_key_exists('shop_id', $input) && $input['shop_id'] !== '') {
                $fields[] = 'shop_id = ?';
                $params[] = (int)$input['shop_id'];
            }
            if (!$fields) {
                send_error('No valid update fields provided', 400);
            }
            $params[] = $targetUserId;
            $pdo->prepare('UPDATE user SET ' . implode(', ', $fields) . ' WHERE user_id = ?')->execute($params);
            log_activity($pdo, $userId, 'update_staff', 'user', $targetUserId);
            send_json(['message' => 'Staff account updated']);
        }

        if ($resource === 'profile') {
            $fullName = trim($input['full_name'] ?? '');
            $email    = strtolower(trim($input['email'] ?? ''));
            if ($fullName === '') {
                send_error('Full name is required', 400);
            }
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                send_error('Enter a valid email address', 400);
            }
            $sql    = 'UPDATE user SET full_name = ?, email = ?';
            $params = [$fullName, $email !== '' ? $email : null];
            if (!empty($input['password'])) {
                if (strlen($input['password']) < 8) {
                    send_error('New password must be at least 8 characters', 400);
                }
                $sql .= ', password_hash = ?';
                $params[] = password_hash($input['password'], PASSWORD_BCRYPT);
            }
            $sql .= ' WHERE user_id = ?';
            $params[] = $userId;
            $pdo->prepare($sql)->execute($params);
            log_activity($pdo, $userId, 'update_profile', 'user', $userId);
            send_json(['message' => 'Profile updated']);
        }
    }

    send_error('Method not allowed', 405);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ((int)($e->errorInfo[1] ?? 0) === 1062) {
        send_error('A duplicate record already exists for one of those unique fields.', 409);
    }
    send_error('Database error while processing your request.', 500);
}
