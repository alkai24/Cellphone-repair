<?php
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

session_start();
require_once '../config/db.php';
require_once '../helpers/response.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$action = $_GET['action'] ?? ($input['action'] ?? '');
$userId = $_SESSION['user_id'] ?? null;
$shopId = $_SESSION['shop_id'] ?? null;
$roles = $_SESSION['roles'] ?? [];
$isOwner = in_array('owner', $roles, true);
$isCashier = in_array('cashier', $roles, true) || in_array('receptionist', $roles, true);
$isTech = in_array('technician', $roles, true);

function require_staff(array $allowed): void {
    global $userId, $roles;
    if (!$userId || !array_intersect($allowed, $roles)) send_error('You do not have permission for this workflow action', 403);
}

function record_status(PDO $pdo, int $repairId, string $oldStatus, string $newStatus, ?string $note = null): void {
    global $userId;
    $stmt = $pdo->prepare('INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$repairId, $oldStatus, $newStatus, $userId, $note]);
}

function get_job(PDO $pdo, int $repairId): array {
    $stmt = $pdo->prepare('SELECT rj.*, c.customer_id, c.first_name, c.last_name, c.phone_number, s.shop_name FROM repair_job rj JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id JOIN customer c ON c.customer_id = cp.customer_id JOIN shop s ON s.shop_id = rj.shop_id WHERE rj.repair_id = ?');
    $stmt->execute([$repairId]); $job = $stmt->fetch();
    if (!$job) send_error('Repair job not found', 404);
    return $job;
}

function require_job_access(array $job): void {
    global $isOwner, $shopId;
    if (!$isOwner && (int)$job['shop_id'] !== (int)$shopId) send_error('This repair belongs to another branch', 403);
}

try {
    // Public customer lookup: no account is required. Five failed attempts per job/IP are allowed per 15 minutes.
    if ($action === 'public_status' && $method === 'GET') {
        $jobNumber = trim($_GET['job_number'] ?? ''); $mobile = trim($_GET['mobile_number'] ?? ''); $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        if (!$jobNumber || !$mobile) send_error('Job order number and mobile number are required', 400);
        $attempts = $pdo->prepare("SELECT COUNT(*) FROM status_lookup_attempt WHERE job_number = ? AND request_ip = ? AND was_successful = 0 AND attempted_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)"); $attempts->execute([$jobNumber, $ip]);
        if ((int)$attempts->fetchColumn() >= 5) send_error('Too many failed attempts. Please try again later.', 429);
        $stmt = $pdo->prepare('SELECT rj.job_number, rj.repair_status, rj.pickup_date, rj.quotation_amount, rj.customer_balance, s.shop_name FROM repair_job rj JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id JOIN customer c ON c.customer_id = cp.customer_id JOIN shop s ON s.shop_id = rj.shop_id WHERE rj.job_number = ? AND c.phone_number = ? LIMIT 1'); $stmt->execute([$jobNumber, $mobile]); $job = $stmt->fetch();
        $log = $pdo->prepare('INSERT INTO status_lookup_attempt (job_number, mobile_hash, request_ip, was_successful) VALUES (?, SHA2(?, 256), ?, ?)'); $log->execute([$jobNumber, $mobile, $ip, $job ? 1 : 0]);
        if (!$job) send_error('Job order number and mobile number do not match', 404);
        send_json(['job_number' => $job['job_number'], 'status' => $job['repair_status'], 'pickup_date' => $job['pickup_date'], 'quotation_amount' => $job['quotation_amount'], 'balance' => $job['customer_balance'], 'branch' => $job['shop_name']]);
    }

    if (!$userId) send_error('Please log in first', 401);

    if ($action === 'intake' && $method === 'POST') {
        require_staff(['owner', 'cashier', 'receptionist']);
        $mobile = trim($input['mobile_number'] ?? ''); $first = trim($input['first_name'] ?? ''); $last = trim($input['last_name'] ?? ''); $imei = trim($input['imei'] ?? '');
        if (!$mobile || !$imei || !$input['device_model'] || !$input['device_type'] || !$input['problem_description']) send_error('Mobile, device type, model, IMEI, and problem description are required', 400);
        $branch = (int)($input['shop_id'] ?? $shopId); if (!$branch) send_error('A branch is required', 400);
        $pdo->beginTransaction();
        $stmt = $pdo->prepare('SELECT customer_id FROM customer WHERE phone_number = ? LIMIT 1'); $stmt->execute([$mobile]); $customerId = $stmt->fetchColumn();
        if (!$customerId) { if (!$first || !$last) { $pdo->rollBack(); send_error('First and last name are required for a new customer', 400); } $stmt = $pdo->prepare('INSERT INTO customer (user_id, first_name, last_name, phone_number, address) VALUES (NULL, ?, ?, ?, ?)'); $stmt->execute([$first, $last, $mobile, trim($input['address'] ?? '')]); $customerId = $pdo->lastInsertId(); }
        $stmt = $pdo->prepare('INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color) VALUES (?, ?, ?, ?, ?, ?)'); $stmt->execute([$customerId, trim($input['device_type']), trim($input['device_model']), trim($input['device_type']), $imei, trim($input['color'] ?? 'Not specified')]); $cellphoneId = $pdo->lastInsertId();
        $requestNumber = 'RR-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)); $stmt = $pdo->prepare('INSERT INTO repair_request (request_number, customer_id, cellphone_id, shop_id, description, alternate_contact, accessories, estimated_pickup_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'); $stmt->execute([$requestNumber, $customerId, $cellphoneId, $branch, trim($input['problem_description']), trim($input['alternate_contact'] ?? ''), trim($input['accessories'] ?? ''), $input['estimated_pickup_date'] ?: null]); $requestId = $pdo->lastInsertId();
        $jobNumber = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)); $stmt = $pdo->prepare('INSERT INTO repair_job (job_number, request_id, shop_id, cellphone_id, created_by, problem_description, repair_status, pickup_date, phone_passcode_hash) VALUES (?, ?, ?, ?, ?, ?, "received", ?, ?)'); $passcode = trim($input['phone_passcode'] ?? ''); $stmt->execute([$jobNumber, $requestId, $branch, $cellphoneId, $userId, trim($input['problem_description']), $input['estimated_pickup_date'] ?: null, $passcode ? password_hash($passcode, PASSWORD_DEFAULT) : null]); $repairId = $pdo->lastInsertId();
        $stub = 'CS-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)); $stmt = $pdo->prepare('INSERT INTO repair_intake (repair_id, request_id, mobile_number, alternate_contact, accessories, damage_description, estimated_pickup_date, claim_stub_number, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'); $stmt->execute([$repairId, $requestId, $mobile, trim($input['alternate_contact'] ?? ''), trim($input['accessories'] ?? ''), trim($input['damage_description'] ?? ''), $input['estimated_pickup_date'] ?: null, $stub, $userId]);
        $pdo->commit(); send_json(['message' => 'Intake recorded', 'repair_id' => $repairId, 'job_number' => $jobNumber, 'claim_stub_number' => $stub], 201);
    }

    if ($action === 'quote' && $method === 'POST') {
        require_staff(['owner', 'cashier', 'receptionist', 'technician']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job);
        $stmt = $pdo->prepare('INSERT INTO repair_quote (repair_id, amount, diagnostic_fee, quote_notes, created_by) VALUES (?, ?, ?, ?, ?)'); $stmt->execute([$job['repair_id'], $input['amount'], $input['diagnostic_fee'] ?? 0, trim($input['quote_notes'] ?? ''), $userId]);
        $pdo->prepare('UPDATE repair_job SET quotation_amount = ?, diagnostic_fee = ?, customer_balance = ?, repair_status = "waiting_approval" WHERE repair_id = ?')->execute([$input['amount'], $input['diagnostic_fee'] ?? 0, $input['amount'] + ($input['diagnostic_fee'] ?? 0), $job['repair_id']]); record_status($pdo, $job['repair_id'], $job['repair_status'], 'waiting_approval', 'Quotation created'); send_json(['message' => 'Quotation sent for customer approval', 'quote_id' => $pdo->lastInsertId() ], 201);
    }

    if ($action === 'diagnosis' && $method === 'POST') {
        require_staff(['technician']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job); if ((int)$job['technician_id'] !== (int)$userId) send_error('This job is not assigned to you', 403); $diagnosis = trim($input['diagnosis'] ?? ''); if (!$diagnosis) send_error('Diagnosis is required', 400); $pdo->prepare('UPDATE repair_job SET diagnosis = ?, repair_status = "diagnosing" WHERE repair_id = ?')->execute([$diagnosis, $job['repair_id']]); if ($job['repair_status'] !== 'diagnosing') record_status($pdo, $job['repair_id'], $job['repair_status'], 'diagnosing', 'Technician diagnosis recorded'); send_json(['message' => 'Diagnosis recorded', 'status' => 'diagnosing']);
    }

    if ($action === 'quote_decision' && $method === 'POST') {
        require_staff(['owner', 'cashier', 'receptionist']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job); $decision = $input['decision'] ?? ''; if (!in_array($decision, ['approved', 'declined'], true)) send_error('Decision must be approved or declined', 400);
        if (trim($input['mobile_number'] ?? '') !== $job['phone_number']) send_error('Customer mobile number does not match', 403);
        $quote = $pdo->prepare('SELECT * FROM repair_quote WHERE repair_id = ? AND quote_status = "pending" ORDER BY quote_id DESC LIMIT 1'); $quote->execute([$job['repair_id']]); $quote = $quote->fetch(); if (!$quote) send_error('No pending quotation found', 404);
        $pdo->beginTransaction(); $pdo->prepare('UPDATE repair_quote SET quote_status = ?, decided_by = ?, decided_at = NOW() WHERE quote_id = ?')->execute([$decision, $userId, $quote['quote_id']]); $next = $decision === 'approved' ? 'waiting_parts' : 'cancelled'; $pdo->prepare('UPDATE repair_job SET repair_status = ? WHERE repair_id = ?')->execute([$next, $job['repair_id']]); $pdo->prepare('INSERT INTO repair_quote_decision (quote_id, decision, customer_name, mobile_number, diagnostic_fee_charged, recorded_by) VALUES (?, ?, ?, ?, ?, ?)')->execute([$quote['quote_id'], $decision, trim($input['customer_name'] ?? ($job['first_name'] . ' ' . $job['last_name'])), $job['phone_number'], $decision === 'declined' ? $quote['diagnostic_fee'] : 0, $userId]); record_status($pdo, $job['repair_id'], $job['repair_status'], $next, 'Customer quotation ' . $decision); $pdo->commit(); send_json(['message' => 'Customer decision recorded', 'status' => $next]);
    }

    if ($action === 'status' && $method === 'PATCH') {
        require_staff(['owner', 'technician']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job); $next = $input['status'] ?? ''; $allowed = ['received', 'diagnosing', 'waiting_approval', 'waiting_parts', 'repairing', 'testing', 'ready', 'cancelled', 'unrepairable']; if (!in_array($next, $allowed, true)) send_error('Invalid repair status', 400); if ($isTech && (int)$job['technician_id'] !== (int)$userId) send_error('This job is not assigned to you', 403); if (in_array($next, ['repairing', 'testing', 'ready'], true)) { $q = $pdo->prepare('SELECT COUNT(*) FROM repair_quote WHERE repair_id = ? AND quote_status = "approved"'); $q->execute([$job['repair_id']]); if (!(int)$q->fetchColumn()) send_error('Recorded customer approval is required before repair', 409); } $pdo->prepare('UPDATE repair_job SET repair_status = ? WHERE repair_id = ?')->execute([$next, $job['repair_id']]); record_status($pdo, $job['repair_id'], $job['repair_status'], $next, trim($input['note'] ?? '') ?: null); send_json(['message' => 'Status updated', 'status' => $next]);
    }

    if ($action === 'reserve_part' && $method === 'POST') {
        require_staff(['owner', 'technician']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job); if ($isTech && (int)$job['technician_id'] !== (int)$userId) send_error('This job is not assigned to you', 403);
        $partId = (int)$input['part_id']; $quantity = (int)$input['quantity']; if ($quantity < 1) send_error('Quantity must be positive', 400);
        $part = $pdo->prepare('SELECT part_id, stock_quantity FROM spare_part WHERE part_id = ? AND shop_id = ?'); $part->execute([$partId, $job['shop_id']]); $part = $part->fetch(); if (!$part || (int)$part['stock_quantity'] < $quantity) send_error('Not enough stock in this branch', 409);
        $pdo->prepare('INSERT INTO part_reservation (repair_id, part_id, quantity_reserved, reserved_by) VALUES (?, ?, ?, ?)')->execute([$job['repair_id'], $partId, $quantity, $userId]);
        if ($job['repair_status'] === 'waiting_parts') { $pdo->prepare('UPDATE repair_job SET repair_status = "repairing" WHERE repair_id = ?')->execute([$job['repair_id']]); record_status($pdo, $job['repair_id'], 'waiting_parts', 'repairing', 'Part reserved'); }
        send_json(['message' => 'Part reserved']);
    }

    if ($action === 'transfer' && $method === 'POST') {
        require_staff(['owner']); $partId = (int)$input['part_id']; $from = (int)$input['from_shop_id']; $to = (int)$input['to_shop_id']; $quantity = (int)$input['quantity']; if (!$partId || !$from || !$to || $from === $to || $quantity < 1) send_error('Valid part, source branch, destination branch, and quantity are required', 400);
        $pdo->beginTransaction(); $part = $pdo->prepare('SELECT * FROM spare_part WHERE part_id = ? AND shop_id = ? FOR UPDATE'); $part->execute([$partId, $from]); $part = $part->fetch(); if (!$part || (int)$part['stock_quantity'] < $quantity) { $pdo->rollBack(); send_error('Source branch does not have enough stock', 409); }
        $destination = $pdo->prepare('SELECT part_id FROM spare_part WHERE shop_id = ? AND part_name = ? FOR UPDATE'); $destination->execute([$to, $part['part_name']]); $destinationId = $destination->fetchColumn();
        $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity - ? WHERE part_id = ?')->execute([$quantity, $partId]);
        if ($destinationId) $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity + ? WHERE part_id = ?')->execute([$quantity, $destinationId]); else $pdo->prepare('INSERT INTO spare_part (shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES (?, ?, ?, ?, ?, ?)')->execute([$to, $part['part_name'], $part['compatible_model'], $quantity, $part['unit_price'], $part['reorder_level']]);
        $pdo->prepare('INSERT INTO stock_transfer (part_id, from_shop_id, to_shop_id, quantity, status, requested_by, approved_by) VALUES (?, ?, ?, ?, "received", ?, ?)')->execute([$partId, $from, $to, $quantity, $userId, $userId]); $pdo->commit(); send_json(['message' => 'Stock transfer recorded']);
    }

    if ($action === 'warranty_return' && $method === 'POST') {
        require_staff(['owner', 'cashier']); $original = get_job($pdo, (int)$input['original_repair_id']); require_job_access($original); if ($original['repair_status'] !== 'released' || (!$original['warranty_expires_at'] || $original['warranty_expires_at'] < date('Y-m-d'))) send_error('This repair is not within its warranty period', 409);
        $pdo->beginTransaction(); $number = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)); $pdo->prepare('INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, problem_description, repair_status, labor_cost, warranty_source_repair_id, pickup_date) VALUES (?, ?, ?, ?, ?, "received", 0, ?, ?)')->execute([$number, (int)$input['shop_id'] ?: $original['shop_id'], $original['cellphone_id'], $userId, trim($input['claim_reason'] ?? 'Warranty return'), $original['repair_id'], $input['pickup_date'] ?: null]); $newId = $pdo->lastInsertId(); $pdo->prepare('INSERT INTO warranty_claim (original_repair_id, warranty_repair_id, claim_reason, status, created_by) VALUES (?, ?, ?, "approved", ?)')->execute([$original['repair_id'], $newId, trim($input['claim_reason'] ?? 'Warranty return'), $userId]); $pdo->commit(); send_json(['message' => 'Warranty return job created', 'repair_id' => $newId, 'job_number' => $number], 201);
    }

    if ($action === 'use_part' && $method === 'POST') {
        require_staff(['owner', 'technician']); $job = get_job($pdo, (int)$input['repair_id']); if ($isTech && (int)$job['technician_id'] !== (int)$userId) send_error('This job is not assigned to you', 403); $partId = (int)$input['part_id']; $quantity = (int)$input['quantity']; if ($quantity < 1) send_error('Quantity must be positive', 400);
        $pdo->beginTransaction(); $part = $pdo->prepare('SELECT * FROM spare_part WHERE part_id = ? AND shop_id = ? FOR UPDATE'); $part->execute([$partId, $job['shop_id']]); $part = $part->fetch(); if (!$part || (int)$part['stock_quantity'] < $quantity) { $pdo->rollBack(); send_error('Not enough stock in this branch', 409); } $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity - ? WHERE part_id = ?')->execute([$quantity, $partId]); $pdo->prepare('INSERT INTO repair_part (repair_id, part_id, quantity_used, unit_price_at_use) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE quantity_used = quantity_used + VALUES(quantity_used)')->execute([$job['repair_id'], $partId, $quantity, $part['unit_price']]); $pdo->prepare('INSERT INTO part_reservation (repair_id, part_id, quantity_reserved, quantity_used, status, reserved_by) VALUES (?, ?, ?, ?, "used", ?)')->execute([$job['repair_id'], $partId, $quantity, $quantity, $userId]); $pdo->commit(); send_json(['message' => 'Part used and stock deducted']);
    }

    if ($action === 'release' && $method === 'POST') {
        require_staff(['owner', 'cashier']); $job = get_job($pdo, (int)$input['repair_id']); require_job_access($job); if ($job['repair_status'] !== 'ready') send_error('Only repairs marked Ready can be released', 409); $balance = (float)$job['customer_balance']; if ($balance > 0 && !$isOwner) send_error('Cannot release a repair with an unpaid balance', 409); $pdo->prepare('UPDATE repair_job SET repair_status = "released", date_released = NOW(), release_approved_by = ?, release_approved_at = NOW(), warranty_expires_at = DATE_ADD(CURDATE(), INTERVAL warranty_days DAY), phone_passcode_hash = NULL WHERE repair_id = ?')->execute([$userId, $job['repair_id']]); record_status($pdo, $job['repair_id'], $job['repair_status'], 'released', $balance > 0 ? 'Owner override used' : 'Payment complete'); send_json(['message' => 'Repair released', 'balance' => $balance]);
    }

    if ($action === 'message' && $method === 'POST') {
        require_staff(['owner', 'cashier', 'technician']); $job = get_job($pdo, (int)$input['repair_id']); if ($isTech && (int)$job['technician_id'] !== (int)$userId) send_error('This job is not assigned to you', 403); $message = trim($input['message'] ?? ''); if (!$message) send_error('Message is required', 400); $pdo->prepare('INSERT INTO repair_note (repair_id, user_id, note_text) VALUES (?, ?, ?)')->execute([$job['repair_id'], $userId, $message]); $type = $input['notification_type'] ?? 'message'; if (!in_array($type, ['ready', 'pickup_date_changed', 'message'], true)) $type = 'message'; $pdo->prepare('INSERT INTO pickup_notification (repair_id, notification_type, message, sent_by) VALUES (?, ?, ?, ?)')->execute([$job['repair_id'], $type, $message, $userId]); send_json(['message' => 'Customer notification recorded'], 201);
    }

    send_error('Unknown workflow action', 404);
} catch (PDOException $e) { if ($pdo->inTransaction()) $pdo->rollBack(); send_error('Database error: ' . $e->getMessage(), 500); }
?>
