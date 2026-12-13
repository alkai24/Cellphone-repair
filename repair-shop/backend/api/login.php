<?php
// backend/api/login.php
require_once '../helpers/response.php';
apply_cors('POST, OPTIONS');

session_start();
require_once '../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_error('Method not allowed', 405);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    $input = $_POST;
}

$identifier = trim($input['username'] ?? $input['email'] ?? '');
$password   = $input['password'] ?? '';

if ($identifier === '' || $password === '') {
    send_error('Username or email and password are required', 400);
}

try {
    $stmt = $pdo->prepare('SELECT * FROM user WHERE username = ? OR email = ? LIMIT 1');
    $stmt->execute([$identifier, $identifier]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        send_error('Invalid username/email or password', 401);
    }

    if (($user['account_status'] ?? 'active') !== 'active') {
        $msg = $user['account_status'] === 'pending'
            ? 'Your account is pending activation. Please contact the shop owner.'
            : 'This account has been disabled. Please contact the shop owner.';
        send_error($msg, 403);
    }

    $roleStmt = $pdo->prepare("
        SELECT r.role_name
        FROM user_role ur
        JOIN role r ON ur.role_id = r.role_id
        WHERE ur.user_id = ?
    ");
    $roleStmt->execute([$user['user_id']]);
    $roles = $roleStmt->fetchAll(PDO::FETCH_COLUMN);

    session_regenerate_id(true);
    $_SESSION['user_id']  = (int)$user['user_id'];
    $_SESSION['shop_id']  = $user['shop_id'] !== null ? (int)$user['shop_id'] : null;
    $_SESSION['username'] = $user['username'];
    $_SESSION['roles']    = $roles;

    log_activity($pdo, (int)$user['user_id'], 'login', 'user', (int)$user['user_id']);

    send_json([
        'message' => 'Login successful',
        'user' => [
            'user_id'   => (int)$user['user_id'],
            'full_name' => $user['full_name'],
            'username'  => $user['username'],
            'email'     => $user['email'],
            'shop_id'   => $user['shop_id'] !== null ? (int)$user['shop_id'] : null,
            'roles'     => $roles,
        ],
    ]);
} catch (PDOException $e) {
    send_error('Unable to process sign-in right now.', 500);
}
