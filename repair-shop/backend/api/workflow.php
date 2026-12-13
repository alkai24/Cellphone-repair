<?php
// backend/api/workflow.php
require_once '../helpers/response.php';
apply_cors('GET, POST, PATCH, OPTIONS');

session_start();
require_once '../config/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$input  = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$action = $_GET['action'] ?? ($input['action'] ?? '');

$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;
$shopId = isset($_SESSION['shop_id']) && $_SESSION['shop_id'] !== null ? (int)$_SESSION['shop_id'] : null;
$roles  = $_SESSION['roles'] ?? [];

$isOwner   = in_array('owner', $roles, true);
$isManager = in_array('branch_manager', $roles, true);
$isCashier = in_array('cashier', $roles, true) || in_array('receptionist', $roles, true);
$isTech    = in_array('technician', $roles, true);

function require_staff(array $allowed): void {
    global $userId, $roles;
    if (!$userId || !array_intersect($allowed, $roles)) {
        send_error('You do not have permission for this workflow action', 403);
    }
}

function record_status(PDO $pdo, int $repairId, string $oldStatus, string $newStatus, ?string $note = null): void {
    global $userId;
    $stmt = $pdo->prepare('INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$repairId, $oldStatus, $newStatus, $userId, $note]);
}

function get_job(PDO $pdo, int $repairId): array {
    $stmt = $pdo->prepare('
        SELECT rj.*, c.customer_id, c.first_name, c.last_name, c.phone_number,
               cp.brand, cp.model, s.shop_name
        FROM repair_job rj
        JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
        JOIN customer c ON c.customer_id = cp.customer_id
        JOIN shop s ON s.shop_id = rj.shop_id
        WHERE rj.repair_id = ?
    ');
    $stmt->execute([$repairId]);
    $job = $stmt->fetch();
    if (!$job) {
        send_error('Repair job not found', 404);
    }
    return $job;
}

function require_job_access(array $job): void {
    global $isOwner, $shopId;
    if (!$isOwner && (int)$job['shop_id'] !== (int)$shopId) {
        send_error('This repair belongs to another branch', 403);
    }
}

try {
    // -------------------------------------------------------------------------
    // Public customer lookup (no account required, rate-limited 5 fails / 15m)
    // -------------------------------------------------------------------------
    if ($action === 'public_status' && $method === 'GET') {
        $jobNumber = trim($_GET['job_number'] ?? '');
        $mobile    = trim($_GET['mobile_number'] ?? '');
        $ip        = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        if (!$jobNumber || !$mobile) {
            send_error('Job order number and mobile number are required', 400);
        }

        $attempts = $pdo->prepare("
            SELECT COUNT(*)
            FROM status_lookup_attempt
            WHERE job_number = ? AND request_ip = ? AND was_successful = 0
              AND attempted_at >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)
        ");
        $attempts->execute([$jobNumber, $ip]);
        if ((int)$attempts->fetchColumn() >= 5) {
            send_error('Too many failed attempts. Please try again in 15 minutes.', 429);
        }

        $stmt = $pdo->prepare('
            SELECT rj.repair_id, rj.job_number, rj.repair_status, rj.pickup_date,
                   rj.quotation_amount, rj.diagnostic_fee, rj.customer_balance,
                   rj.warranty_expires_at, rj.date_received,
                   TRIM(CONCAT(cp.brand, " ", cp.model)) AS device_name,
                   s.shop_name, s.contact_number AS shop_contact,
                   ri.claim_stub_number
            FROM repair_job rj
            JOIN cellphone cp ON cp.cellphone_id = rj.cellphone_id
            JOIN customer c ON c.customer_id = cp.customer_id
            JOIN shop s ON s.shop_id = rj.shop_id
            LEFT JOIN repair_intake ri ON ri.repair_id = rj.repair_id
            WHERE rj.job_number = ? AND c.phone_number = ?
            LIMIT 1
        ');
        $stmt->execute([$jobNumber, $mobile]);
        $job = $stmt->fetch();

        $pdo->prepare('INSERT INTO status_lookup_attempt (job_number, mobile_hash, request_ip, was_successful) VALUES (?, SHA2(?, 256), ?, ?)')
            ->execute([$jobNumber, $mobile, $ip, $job ? 1 : 0]);

        if (!$job) {
            send_error('Job order number and mobile number do not match', 404);
        }

        $histStmt = $pdo->prepare('SELECT new_status, changed_at, note FROM repair_status_history WHERE repair_id = ? ORDER BY changed_at DESC LIMIT 8');
        $histStmt->execute([$job['repair_id']]);

        send_json([
            'job_number'          => $job['job_number'],
            'claim_stub_number'   => $job['claim_stub_number'],
            'device_name'         => $job['device_name'],
            'status'              => $job['repair_status'],
            'pickup_date'         => $job['pickup_date'],
            'quotation_amount'    => $job['quotation_amount'],
            'diagnostic_fee'      => $job['diagnostic_fee'],
            'balance'             => $job['customer_balance'],
            'warranty_expires_at' => $job['warranty_expires_at'],
            'branch'              => $job['shop_name'],
            'branch_contact'      => $job['shop_contact'],
            'history'             => $histStmt->fetchAll(),
        ]);
    }

    if (!$userId) {
        send_error('Please log in first', 401);
    }

    // -------------------------------------------------------------------------
    // 1. INTAKE (Counter / Manager / Owner)
    // -------------------------------------------------------------------------
    if ($action === 'intake' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist']);
        $mobile      = trim($input['mobile_number'] ?? '');
        $first       = trim($input['first_name'] ?? '');
        $last        = trim($input['last_name'] ?? '');
        $address     = trim($input['address'] ?? '');
        $imei        = trim($input['imei'] ?? '');
        $deviceType  = trim($input['device_type'] ?? 'Smartphone');
        $brand       = trim($input['brand'] ?? '') ?: $deviceType;
        $deviceModel = trim($input['device_model'] ?? '');
        $color       = trim($input['color'] ?? 'Not specified');
        $problem     = trim($input['problem_description'] ?? '');

        if (!$mobile || !$imei || !$deviceModel || !$deviceType || !$problem) {
            send_error('Mobile number, device type, model, IMEI, and problem description are required', 400);
        }

        $branch = $isOwner ? (int)($input['shop_id'] ?? $shopId) : (int)$shopId;
        if (!$branch) {
            send_error('A branch is required', 400);
        }

        $pdo->beginTransaction();

        // Find or create customer
        $stmt = $pdo->prepare('SELECT customer_id, first_name, last_name FROM customer WHERE phone_number = ? LIMIT 1');
        $stmt->execute([$mobile]);
        $existingCustomer = $stmt->fetch();
        if ($existingCustomer) {
            $customerId   = (int)$existingCustomer['customer_id'];
            $customerName = $existingCustomer['first_name'] . ' ' . $existingCustomer['last_name'];
        } else {
            if (!$first || !$last) {
                $pdo->rollBack();
                send_error('First and last name are required for a new customer', 400);
            }
            $pdo->prepare('INSERT INTO customer (user_id, first_name, last_name, phone_number, address) VALUES (NULL, ?, ?, ?, ?)')
                ->execute([$first, $last, $mobile, $address]);
            $customerId   = (int)$pdo->lastInsertId();
            $customerName = "$first $last";
        }

        // Reuse existing cellphone if IMEI is already registered (prevents UNIQUE crash on returning devices)
        $phoneStmt = $pdo->prepare('SELECT cellphone_id FROM cellphone WHERE imei = ? LIMIT 1');
        $phoneStmt->execute([$imei]);
        $cellphoneId = $phoneStmt->fetchColumn();
        if ($cellphoneId) {
            $cellphoneId = (int)$cellphoneId;
            $pdo->prepare('UPDATE cellphone SET customer_id = ?, brand = ?, model = ?, device_type = ?, color = ? WHERE cellphone_id = ?')
                ->execute([$customerId, $brand, $deviceModel, $deviceType, $color, $cellphoneId]);
        } else {
            $pdo->prepare('INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$customerId, $brand, $deviceModel, $deviceType, $imei, $color]);
            $cellphoneId = (int)$pdo->lastInsertId();
        }

        $pickupDate = !empty($input['estimated_pickup_date']) ? $input['estimated_pickup_date'] : null;

        $requestNumber = 'RR-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        $pdo->prepare('
            INSERT INTO repair_request (request_number, customer_id, cellphone_id, shop_id, description, alternate_contact, accessories, estimated_pickup_date, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, "approved")
        ')->execute([
            $requestNumber,
            $customerId,
            $cellphoneId,
            $branch,
            $problem,
            trim($input['alternate_contact'] ?? ''),
            trim($input['accessories'] ?? ''),
            $pickupDate,
        ]);
        $requestId = (int)$pdo->lastInsertId();

        $jobNumber = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        $passcode  = trim($input['phone_passcode'] ?? '');
        $pdo->prepare('
            INSERT INTO repair_job (job_number, request_id, shop_id, cellphone_id, created_by, problem_description, repair_status, pickup_date, phone_passcode_hash)
            VALUES (?, ?, ?, ?, ?, ?, "received", ?, ?)
        ')->execute([
            $jobNumber,
            $requestId,
            $branch,
            $cellphoneId,
            $userId,
            $problem,
            $pickupDate,
            $passcode !== '' ? password_hash($passcode, PASSWORD_DEFAULT) : null,
        ]);
        $repairId = (int)$pdo->lastInsertId();

        $stub = 'CS-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        $pdo->prepare('
            INSERT INTO repair_intake (repair_id, request_id, mobile_number, alternate_contact, accessories, damage_description, estimated_pickup_date, claim_stub_number, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ')->execute([
            $repairId,
            $requestId,
            $mobile,
            trim($input['alternate_contact'] ?? ''),
            trim($input['accessories'] ?? ''),
            trim($input['damage_description'] ?? ''),
            $pickupDate,
            $stub,
            $userId,
        ]);

        record_status($pdo, $repairId, 'new', 'received', 'Device checked in at counter');

        $shopStmt = $pdo->prepare('SELECT shop_name, address, contact_number FROM shop WHERE shop_id = ?');
        $shopStmt->execute([$branch]);
        $shopInfo = $shopStmt->fetch();

        $pdo->commit();
        log_activity($pdo, $userId, 'intake', 'repair_job', $repairId);

        send_json([
            'message'           => 'Intake recorded successfully',
            'repair_id'         => $repairId,
            'job_number'        => $jobNumber,
            'claim_stub_number' => $stub,
            'stub'              => [
                'job_number'        => $jobNumber,
                'claim_stub_number' => $stub,
                'customer_name'     => $customerName,
                'mobile_number'     => $mobile,
                'device_name'       => trim("$brand $deviceModel"),
                'imei'              => $imei,
                'color'             => $color,
                'problem'           => $problem,
                'damage'            => trim($input['damage_description'] ?? ''),
                'accessories'       => trim($input['accessories'] ?? ''),
                'pickup_date'       => $pickupDate,
                'branch_name'       => $shopInfo['shop_name'] ?? '',
                'branch_address'    => $shopInfo['address'] ?? '',
                'branch_contact'    => $shopInfo['contact_number'] ?? '',
                'received_at'       => date('Y-m-d H:i'),
            ],
        ], 201);
    }

    // -------------------------------------------------------------------------
    // 2. DIAGNOSIS (Technician / Manager / Owner)
    // -------------------------------------------------------------------------
    if ($action === 'diagnosis' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);
        if ($isTech && !$isOwner && !$isManager && (int)$job['technician_id'] !== $userId) {
            send_error('This job is not assigned to you', 403);
        }
        $diagnosis = trim($input['diagnosis'] ?? '');
        if ($diagnosis === '') {
            send_error('Diagnosis details are required', 400);
        }
        $pdo->prepare('UPDATE repair_job SET diagnosis = ?, repair_status = "diagnosing" WHERE repair_id = ?')
            ->execute([$diagnosis, $job['repair_id']]);
        if ($job['repair_status'] !== 'diagnosing') {
            record_status($pdo, (int)$job['repair_id'], $job['repair_status'], 'diagnosing', 'Diagnosis recorded');
        }
        log_activity($pdo, $userId, 'record_diagnosis', 'repair_job', (int)$job['repair_id']);
        send_json(['message' => 'Diagnosis recorded', 'status' => 'diagnosing']);
    }

    // -------------------------------------------------------------------------
    // 3. QUOTATION (Technician / Counter / Manager / Owner)
    // -------------------------------------------------------------------------
    if ($action === 'quote' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);
        $amount = (float)($input['amount'] ?? 0);
        $diagFee = max(0, (float)($input['diagnostic_fee'] ?? 0));
        if ($amount < 0) {
            send_error('Quotation amount must be non-negative', 400);
        }

        $pdo->beginTransaction();
        // Supersede any previously pending quotes
        $pdo->prepare('UPDATE repair_quote SET quote_status = "superseded" WHERE repair_id = ? AND quote_status = "pending"')
            ->execute([$job['repair_id']]);

        $pdo->prepare('INSERT INTO repair_quote (repair_id, amount, diagnostic_fee, quote_notes, created_by) VALUES (?, ?, ?, ?, ?)')
            ->execute([$job['repair_id'], $amount, $diagFee, trim($input['quote_notes'] ?? ''), $userId]);
        $quoteId = (int)$pdo->lastInsertId();

        // Compute already completed payments so balance stays accurate on re-quote
        $paidStmt = $pdo->prepare('SELECT COALESCE(SUM(amount), 0) FROM payment WHERE repair_id = ? AND payment_status = "completed"');
        $paidStmt->execute([$job['repair_id']]);
        $alreadyPaid = (float)$paidStmt->fetchColumn();
        $newBalance  = max(0, ($amount + $diagFee) - $alreadyPaid);

        $pdo->prepare('UPDATE repair_job SET quotation_amount = ?, diagnostic_fee = ?, customer_balance = ?, repair_status = "waiting_approval" WHERE repair_id = ?')
            ->execute([$amount, $diagFee, $newBalance, $job['repair_id']]);

        record_status($pdo, (int)$job['repair_id'], $job['repair_status'], 'waiting_approval', 'Quotation created: ₱' . number_format($amount, 2));
        $pdo->commit();
        log_activity($pdo, $userId, 'create_quote', 'repair_quote', $quoteId);
        send_json(['message' => 'Quotation sent for customer approval', 'quote_id' => $quoteId], 201);
    }

    // -------------------------------------------------------------------------
    // 4. QUOTE DECISION (Owner / Manager / Cashier / Receptionist)
    // -------------------------------------------------------------------------
    if ($action === 'quote_decision' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);

        $decision = $input['decision'] ?? '';
        if (!in_array($decision, ['approved', 'declined'], true)) {
            send_error('Decision must be approved or declined', 400);
        }
        $inputMobile = preg_replace('/\D+/', '', trim($input['mobile_number'] ?? ''));
        $jobMobile   = preg_replace('/\D+/', '', (string)$job['phone_number']);
        if ($inputMobile === '' || $inputMobile !== $jobMobile) {
            send_error('Customer mobile number does not match the intake record', 403);
        }

        $quoteStmt = $pdo->prepare('SELECT * FROM repair_quote WHERE repair_id = ? AND quote_status = "pending" ORDER BY quote_id DESC LIMIT 1');
        $quoteStmt->execute([$job['repair_id']]);
        $quote = $quoteStmt->fetch();
        if (!$quote) {
            send_error('No pending quotation found for this job', 404);
        }

        $pdo->beginTransaction();
        $pdo->prepare('UPDATE repair_quote SET quote_status = ?, decided_by = ?, decided_at = NOW() WHERE quote_id = ?')
            ->execute([$decision, $userId, $quote['quote_id']]);

        $next = $decision === 'approved' ? 'waiting_parts' : 'cancelled';

        if ($decision === 'declined') {
            // Only charge diagnostic fee when customer declines repair
            $paidStmt = $pdo->prepare('SELECT COALESCE(SUM(amount), 0) FROM payment WHERE repair_id = ? AND payment_status = "completed"');
            $paidStmt->execute([$job['repair_id']]);
            $alreadyPaid = (float)$paidStmt->fetchColumn();
            $declinedBalance = max(0, (float)$quote['diagnostic_fee'] - $alreadyPaid);
            $pdo->prepare('UPDATE repair_job SET repair_status = ?, customer_balance = ? WHERE repair_id = ?')
                ->execute([$next, $declinedBalance, $job['repair_id']]);
        } else {
            $pdo->prepare('UPDATE repair_job SET repair_status = ? WHERE repair_id = ?')
                ->execute([$next, $job['repair_id']]);
        }

        $pdo->prepare('
            INSERT INTO repair_quote_decision (quote_id, decision, customer_name, mobile_number, diagnostic_fee_charged, recorded_by)
            VALUES (?, ?, ?, ?, ?, ?)
        ')->execute([
            $quote['quote_id'],
            $decision,
            trim($input['customer_name'] ?? ($job['first_name'] . ' ' . $job['last_name'])),
            $job['phone_number'],
            $decision === 'declined' ? $quote['diagnostic_fee'] : 0,
            $userId,
        ]);

        record_status($pdo, (int)$job['repair_id'], $job['repair_status'], $next, 'Customer quotation ' . $decision);
        $pdo->commit();
        log_activity($pdo, $userId, 'quote_' . $decision, 'repair_job', (int)$job['repair_id']);
        send_json(['message' => 'Customer decision recorded', 'status' => $next]);
    }

    // -------------------------------------------------------------------------
    // 5. STATUS TRANSITION (Owner / Manager / Technician)
    // -------------------------------------------------------------------------
    if ($action === 'status' && $method === 'PATCH') {
        require_staff(['owner', 'branch_manager', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);

        $next = $input['status'] ?? '';
        $allowed = ['received', 'diagnosing', 'waiting_approval', 'waiting_parts', 'repairing', 'testing', 'ready', 'cancelled', 'unrepairable'];
        if (!in_array($next, $allowed, true)) {
            send_error('Invalid repair status. Use the Release action to release a completed device.', 400);
        }
        if ($isTech && !$isOwner && !$isManager && (int)$job['technician_id'] !== $userId) {
            send_error('This job is not assigned to you', 403);
        }

        // Require approved quote before moving into active repair (unless warranty job)
        if (in_array($next, ['repairing', 'testing', 'ready'], true) && empty($job['warranty_source_repair_id'])) {
            $q = $pdo->prepare('SELECT COUNT(*) FROM repair_quote WHERE repair_id = ? AND quote_status = "approved"');
            $q->execute([$job['repair_id']]);
            if (!(int)$q->fetchColumn()) {
                send_error('Recorded customer quotation approval is required before starting repair', 409);
            }
        }

        if ($next === 'ready') {
            $pdo->prepare('UPDATE repair_job SET repair_status = ?, date_completed = COALESCE(date_completed, NOW()) WHERE repair_id = ?')
                ->execute([$next, $job['repair_id']]);
        } else {
            $pdo->prepare('UPDATE repair_job SET repair_status = ? WHERE repair_id = ?')
                ->execute([$next, $job['repair_id']]);
        }

        record_status($pdo, (int)$job['repair_id'], $job['repair_status'], $next, trim($input['note'] ?? '') ?: null);
        log_activity($pdo, $userId, 'status_' . $next, 'repair_job', (int)$job['repair_id']);
        send_json(['message' => 'Status updated to ' . str_replace('_', ' ', $next), 'status' => $next]);
    }

    // -------------------------------------------------------------------------
    // 6. RESERVE PART (Owner / Manager / Technician)
    // -------------------------------------------------------------------------
    if ($action === 'reserve_part' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);
        if ($isTech && !$isOwner && !$isManager && (int)$job['technician_id'] !== $userId) {
            send_error('This job is not assigned to you', 403);
        }
        $partId   = (int)($input['part_id'] ?? 0);
        $quantity = (int)($input['quantity'] ?? 0);
        if ($partId < 1 || $quantity < 1) {
            send_error('Valid part and positive quantity are required', 400);
        }

        $pdo->beginTransaction();
        $partStmt = $pdo->prepare('SELECT part_id, stock_quantity FROM spare_part WHERE part_id = ? AND shop_id = ? FOR UPDATE');
        $partStmt->execute([$partId, $job['shop_id']]);
        $part = $partStmt->fetch();
        if (!$part) {
            $pdo->rollBack();
            send_error('Part was not found in this branch', 404);
        }

        $resStmt = $pdo->prepare('SELECT COALESCE(SUM(quantity_reserved - quantity_used), 0) FROM part_reservation WHERE part_id = ? AND status = "reserved"');
        $resStmt->execute([$partId]);
        $alreadyReserved = (int)$resStmt->fetchColumn();
        $available = (int)$part['stock_quantity'] - $alreadyReserved;
        if ($available < $quantity) {
            $pdo->rollBack();
            send_error("Not enough available stock in this branch ($available unreserved left)", 409);
        }

        $pdo->prepare('INSERT INTO part_reservation (repair_id, part_id, quantity_reserved, reserved_by) VALUES (?, ?, ?, ?)')
            ->execute([$job['repair_id'], $partId, $quantity, $userId]);

        if ($job['repair_status'] === 'waiting_parts') {
            $pdo->prepare('UPDATE repair_job SET repair_status = "repairing" WHERE repair_id = ?')->execute([$job['repair_id']]);
            record_status($pdo, (int)$job['repair_id'], 'waiting_parts', 'repairing', 'Part reserved; ready to repair');
        }
        $pdo->commit();
        log_activity($pdo, $userId, 'reserve_part', 'spare_part', $partId);
        send_json(['message' => 'Part reserved for this repair']);
    }

    // -------------------------------------------------------------------------
    // 7. USE PART & DEDUCT STOCK (Owner / Manager / Technician)
    // -------------------------------------------------------------------------
    if ($action === 'use_part' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);
        if ($isTech && !$isOwner && !$isManager && (int)$job['technician_id'] !== $userId) {
            send_error('This job is not assigned to you', 403);
        }
        $partId   = (int)($input['part_id'] ?? 0);
        $quantity = (int)($input['quantity'] ?? 0);
        if ($partId < 1 || $quantity < 1) {
            send_error('Valid part and positive quantity are required', 400);
        }

        $pdo->beginTransaction();
        $partStmt = $pdo->prepare('SELECT * FROM spare_part WHERE part_id = ? AND shop_id = ? FOR UPDATE');
        $partStmt->execute([$partId, $job['shop_id']]);
        $part = $partStmt->fetch();
        if (!$part || (int)$part['stock_quantity'] < $quantity) {
            $pdo->rollBack();
            send_error('Not enough stock in this branch', 409);
        }

        $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity - ? WHERE part_id = ?')->execute([$quantity, $partId]);
        $pdo->prepare('
            INSERT INTO repair_part (repair_id, part_id, quantity_used, unit_price_at_use)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE quantity_used = quantity_used + VALUES(quantity_used)
        ')->execute([$job['repair_id'], $partId, $quantity, $part['unit_price']]);

        // Fulfill an existing active reservation if one exists for this repair & part
        $existingRes = $pdo->prepare('SELECT reservation_id, quantity_reserved, quantity_used FROM part_reservation WHERE repair_id = ? AND part_id = ? AND status = "reserved" ORDER BY reservation_id ASC LIMIT 1');
        $existingRes->execute([$job['repair_id'], $partId]);
        $res = $existingRes->fetch();
        if ($res) {
            $newUsed   = (int)$res['quantity_used'] + $quantity;
            $newStatus = $newUsed >= (int)$res['quantity_reserved'] ? 'used' : 'reserved';
            $pdo->prepare('UPDATE part_reservation SET quantity_used = ?, status = ? WHERE reservation_id = ?')
                ->execute([$newUsed, $newStatus, $res['reservation_id']]);
        } else {
            $pdo->prepare('INSERT INTO part_reservation (repair_id, part_id, quantity_reserved, quantity_used, status, reserved_by) VALUES (?, ?, ?, ?, "used", ?)')
                ->execute([$job['repair_id'], $partId, $quantity, $quantity, $userId]);
        }

        $pdo->commit();
        log_activity($pdo, $userId, 'use_part', 'spare_part', $partId);
        send_json(['message' => 'Part used and branch stock deducted']);
    }

    // -------------------------------------------------------------------------
    // 8. INTER-BRANCH STOCK TRANSFER (Owner)
    // -------------------------------------------------------------------------
    if ($action === 'transfer' && $method === 'POST') {
        require_staff(['owner']);
        $partId   = (int)($input['part_id'] ?? 0);
        $from     = (int)($input['from_shop_id'] ?? 0);
        $to       = (int)($input['to_shop_id'] ?? 0);
        $quantity = (int)($input['quantity'] ?? 0);
        if (!$partId || !$from || !$to || $from === $to || $quantity < 1) {
            send_error('Valid part, source branch, destination branch, and quantity are required', 400);
        }

        $pdo->beginTransaction();
        $partStmt = $pdo->prepare('SELECT * FROM spare_part WHERE part_id = ? AND shop_id = ? FOR UPDATE');
        $partStmt->execute([$partId, $from]);
        $part = $partStmt->fetch();
        if (!$part || (int)$part['stock_quantity'] < $quantity) {
            $pdo->rollBack();
            send_error('Source branch does not have enough stock', 409);
        }

        $destStmt = $pdo->prepare('SELECT part_id FROM spare_part WHERE shop_id = ? AND part_name = ? FOR UPDATE');
        $destStmt->execute([$to, $part['part_name']]);
        $destinationId = $destStmt->fetchColumn();

        $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity - ? WHERE part_id = ?')->execute([$quantity, $partId]);
        if ($destinationId) {
            $pdo->prepare('UPDATE spare_part SET stock_quantity = stock_quantity + ? WHERE part_id = ?')->execute([$quantity, $destinationId]);
        } else {
            $pdo->prepare('INSERT INTO spare_part (shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$to, $part['part_name'], $part['compatible_model'], $quantity, $part['unit_price'], $part['reorder_level']]);
        }

        $pdo->prepare('INSERT INTO stock_transfer (part_id, from_shop_id, to_shop_id, quantity, status, requested_by, approved_by, received_at) VALUES (?, ?, ?, ?, "received", ?, ?, NOW())')
            ->execute([$partId, $from, $to, $quantity, $userId, $userId]);
        $pdo->commit();
        log_activity($pdo, $userId, 'stock_transfer', 'spare_part', $partId);
        send_json(['message' => 'Stock transferred between branches successfully']);
    }

    // -------------------------------------------------------------------------
    // 9. WARRANTY RETURN (Owner / Manager / Cashier / Receptionist)
    // -------------------------------------------------------------------------
    if ($action === 'warranty_return' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist']);
        $original = get_job($pdo, (int)($input['original_repair_id'] ?? 0));
        require_job_access($original);
        if ($original['repair_status'] !== 'released' || !$original['warranty_expires_at'] || $original['warranty_expires_at'] < date('Y-m-d')) {
            send_error('This repair is not eligible or is outside its warranty period', 409);
        }

        $reason = trim($input['claim_reason'] ?? '');
        if ($reason === '') {
            send_error('Claim reason is required', 400);
        }
        $targetBranch = !empty($input['shop_id']) && $isOwner ? (int)$input['shop_id'] : (int)$original['shop_id'];
        $pickupDate   = !empty($input['pickup_date']) ? $input['pickup_date'] : null;

        $pdo->beginTransaction();
        $number = 'RJ-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        $pdo->prepare('
            INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, problem_description, repair_status, labor_cost, warranty_source_repair_id, pickup_date)
            VALUES (?, ?, ?, ?, ?, "received", 0, ?, ?)
        ')->execute([$number, $targetBranch, $original['cellphone_id'], $userId, $reason, $original['repair_id'], $pickupDate]);
        $newId = (int)$pdo->lastInsertId();

        $pdo->prepare('INSERT INTO warranty_claim (original_repair_id, warranty_repair_id, claim_reason, status, created_by) VALUES (?, ?, ?, "approved", ?)')
            ->execute([$original['repair_id'], $newId, $reason, $userId]);

        record_status($pdo, $newId, 'new', 'received', 'Warranty return from ' . $original['job_number']);
        $pdo->commit();
        log_activity($pdo, $userId, 'warranty_return', 'repair_job', $newId);
        send_json(['message' => 'Warranty return job created', 'repair_id' => $newId, 'job_number' => $number], 201);
    }

    // -------------------------------------------------------------------------
    // 10. RELEASE DEVICE (Owner / Manager / Cashier / Receptionist)
    // -------------------------------------------------------------------------
    if ($action === 'release' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);

        if ($job['repair_status'] !== 'ready') {
            send_error('Only repairs marked Ready can be released', 409);
        }
        $balance = (float)$job['customer_balance'];
        if ($balance > 0 && !$isOwner) {
            send_error('Cannot release a device with an unpaid balance of ₱' . number_format($balance, 2) . '. Collect payment first.', 409);
        }

        $pdo->prepare('
            UPDATE repair_job
            SET repair_status = "released",
                date_released = NOW(),
                release_approved_by = ?,
                release_approved_at = NOW(),
                warranty_expires_at = DATE_ADD(CURDATE(), INTERVAL warranty_days DAY),
                phone_passcode_hash = NULL
            WHERE repair_id = ?
        ')->execute([$userId, $job['repair_id']]);

        record_status($pdo, (int)$job['repair_id'], $job['repair_status'], 'released', $balance > 0 ? 'Released with owner balance override' : 'Payment settled; device released');
        log_activity($pdo, $userId, 'release_device', 'repair_job', (int)$job['repair_id']);
        send_json(['message' => 'Device released and warranty activated', 'balance' => $balance]);
    }

    // -------------------------------------------------------------------------
    // 11. CUSTOMER NOTIFICATION / MESSAGE (All Staff, branch-scoped)
    // -------------------------------------------------------------------------
    if ($action === 'message' && $method === 'POST') {
        require_staff(['owner', 'branch_manager', 'cashier', 'receptionist', 'technician']);
        $job = get_job($pdo, (int)($input['repair_id'] ?? 0));
        require_job_access($job);
        if ($isTech && !$isOwner && !$isManager && (int)$job['technician_id'] !== $userId) {
            send_error('This job is not assigned to you', 403);
        }
        $message = trim($input['message'] ?? '');
        if ($message === '') {
            send_error('Message text is required', 400);
        }

        $pdo->prepare('INSERT INTO repair_note (repair_id, user_id, note_text) VALUES (?, ?, ?)')
            ->execute([$job['repair_id'], $userId, $message]);

        $type = $input['notification_type'] ?? 'message';
        if (!in_array($type, ['ready', 'pickup_date_changed', 'message'], true)) {
            $type = 'message';
        }
        $pdo->prepare('INSERT INTO pickup_notification (repair_id, notification_type, message, sent_by) VALUES (?, ?, ?, ?)')
            ->execute([$job['repair_id'], $type, $message, $userId]);

        send_json(['message' => 'Customer notification recorded'], 201);
    }

    send_error('Unknown workflow action', 404);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    send_error('Database error while processing workflow action.', 500);
}
