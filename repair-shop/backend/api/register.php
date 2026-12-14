<?php
// backend/api/register.php
require_once '../helpers/response.php';
apply_cors('POST, OPTIONS');

session_start();
require_once '../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_error('Method not allowed', 405);
}

$input      = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$firstName  = trim($input['first_name'] ?? '');
$middleName = trim($input['middle_name'] ?? '');
$lastName   = trim($input['last_name'] ?? '');
$email      = strtolower(trim($input['email'] ?? ''));
$password   = $input['password'] ?? '';
$phone      = trim($input['phone_number'] ?? '');
$address    = trim($input['address'] ?? '');

// Backward-compatible fallback if full_name is ever sent directly
if ($firstName === '' && $lastName === '' && !empty($input['full_name'])) {
    $parts = preg_split('/\s+/', trim($input['full_name']), 2);
    $firstName = $parts[0] ?? '';
    $lastName  = $parts[1] ?? '';
}

if (!$firstName || !$lastName || !$email || !$password || !$phone || !$address) {
    send_error('First name, last name, email, mobile number, address, and password are required', 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_error('Please provide a valid email address', 400);
}
if (strlen($password) < 8) {
    send_error('Password must be at least 8 characters', 400);
}

$fullName = trim(preg_replace('/\s+/', ' ', "$firstName $middleName $lastName"));
$middleDb = $middleName !== '' ? $middleName : null;

try {
    $pdo->beginTransaction();

    $check = $pdo->prepare('SELECT user_id FROM user WHERE email = ?');
    $check->execute([$email]);
    if ($check->fetch()) {
        $pdo->rollBack();
        send_error('An account with this email already exists', 409);
    }

    $baseSlug = trim(strtolower(preg_replace('/[^a-zA-Z0-9]+/', '.', "$firstName.$lastName")), '.');
    $username = substr($baseSlug ?: 'customer', 0, 40) . '.' . random_int(100, 999);

    $stmt = $pdo->prepare('INSERT INTO user (shop_id, full_name, username, email, password_hash, account_status) VALUES (NULL, ?, ?, ?, ?, "active")');
    $stmt->execute([$fullName, $username, $email, password_hash($password, PASSWORD_BCRYPT)]);
    $userId = (int)$pdo->lastInsertId();

    $roleId = $pdo->query("SELECT role_id FROM role WHERE role_name = 'customer'")->fetchColumn();
    if (!$roleId) {
        $pdo->rollBack();
        send_error('Customer role is not configured in the database', 500);
    }

    $pdo->prepare('INSERT INTO user_role (user_id, role_id) VALUES (?, ?)')->execute([$userId, $roleId]);

    // Link existing walk-in customer profile with the same mobile number if not yet linked to an account
    $existingCustomer = $pdo->prepare('SELECT customer_id FROM customer WHERE phone_number = ? AND user_id IS NULL LIMIT 1');
    $existingCustomer->execute([$phone]);
    $linkedCustomerId = $existingCustomer->fetchColumn();

    if ($linkedCustomerId) {
        $pdo->prepare('UPDATE customer SET user_id = ?, first_name = ?, middle_name = ?, last_name = ?, address = ? WHERE customer_id = ?')
            ->execute([$userId, $firstName, $middleDb, $lastName, $address, $linkedCustomerId]);
    } else {
        $pdo->prepare('INSERT INTO customer (user_id, first_name, middle_name, last_name, phone_number, address) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$userId, $firstName, $middleDb, $lastName, $phone, $address]);
    }

    $pdo->commit();

    session_regenerate_id(true);
    $_SESSION['user_id']  = $userId;
    $_SESSION['shop_id']  = null;
    $_SESSION['username'] = $username;
    $_SESSION['roles']    = ['customer'];

    log_activity($pdo, $userId, 'register', 'user', $userId);

    send_json([
        'message' => 'Customer account created successfully',
        'user' => [
            'user_id'     => $userId,
            'full_name'   => $fullName,
            'first_name'  => $firstName,
            'middle_name' => $middleDb,
            'last_name'   => $lastName,
            'username'    => $username,
            'email'       => $email,
            'shop_id'     => null,
            'roles'       => ['customer'],
        ],
    ], 201);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ((int)($e->errorInfo[1] ?? 0) === 1062) {
        send_error('That email or username is already registered', 409);
    }
    send_error('Could not create account. Please try again.', 500);
}
