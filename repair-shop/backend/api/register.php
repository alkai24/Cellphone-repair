<?php
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/db.php';
require_once '../helpers/response.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') send_error('Method not allowed', 405);
$input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$fullName = trim($input['full_name'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';
$phone = trim($input['phone_number'] ?? '');
$address = trim($input['address'] ?? '');

if (!$fullName || !$email || !$password || !$phone || !$address) send_error('All fields are required', 400);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) send_error('Please provide a valid email address', 400);
if (strlen($password) < 8) send_error('Password must be at least 8 characters', 400);

$parts = preg_split('/\s+/', $fullName, 2);
$firstName = $parts[0]; $lastName = $parts[1] ?? '';
if (!$lastName) send_error('Please provide your first and last name', 400);

try {
    $pdo->beginTransaction();
    $check = $pdo->prepare('SELECT user_id FROM user WHERE email = ?');
    $check->execute([$email]);
    if ($check->fetch()) { $pdo->rollBack(); send_error('An account with this email already exists', 409); }

    $username = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '.', $fullName)) . '.' . random_int(100, 999);
    $stmt = $pdo->prepare('INSERT INTO user (shop_id, full_name, username, email, password_hash, account_status) VALUES (NULL, ?, ?, ?, ?, "active")');
    $stmt->execute([$fullName, $username, $email, password_hash($password, PASSWORD_BCRYPT)]);
    $userId = $pdo->lastInsertId();
    $roleId = $pdo->query("SELECT role_id FROM role WHERE role_name = 'customer'")->fetchColumn();
    if (!$roleId) { $pdo->rollBack(); send_error('Customer role is not configured', 500); }
    $pdo->prepare('INSERT INTO user_role (user_id, role_id) VALUES (?, ?)')->execute([$userId, $roleId]);
    $pdo->prepare('INSERT INTO customer (user_id, first_name, last_name, phone_number, address) VALUES (?, ?, ?, ?, ?)')->execute([$userId, $firstName, $lastName, $phone, $address]);
    $pdo->commit();
    send_json(['message' => 'Customer account created', 'user' => ['user_id' => $userId, 'full_name' => $fullName, 'username' => $username, 'email' => $email, 'roles' => ['customer']]], 201);
} catch (PDOException $e) { if ($pdo->inTransaction()) $pdo->rollBack(); if ((int)$e->errorInfo[1] === 1062) send_error('That email or username is already registered', 409); send_error('Database error: ' . $e->getMessage(), 500); }
?>
