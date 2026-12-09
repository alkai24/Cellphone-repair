<?php
// backend/api/login.php
// Allow CORS - THE ULTIMATE FIX
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

session_start();
require_once '../config/db.php';
require_once '../helpers/response.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_error('Method not allowed', 405);
}

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

// If not JSON, try form data
if (!$input) {
    $input = $_POST;
}

$username = trim($input['username'] ?? $input['email'] ?? '');
$password = $input['password'] ?? '';

if (empty($username) || empty($password)) {
    send_error('Username and password are required', 400);
}

try {
    // Fetch the user (Prepared Statement)
    $stmt = $pdo->prepare("SELECT * FROM user WHERE username = ? OR email = ? LIMIT 1");
    $stmt->execute([$username, $username]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password_hash'])) {
        // Fetch user roles
        $roleStmt = $pdo->prepare("
            SELECT r.role_name 
            FROM user_role ur 
            JOIN role r ON ur.role_id = r.role_id 
            WHERE ur.user_id = ?
        ");
        $roleStmt->execute([$user['user_id']]);
        $roles = $roleStmt->fetchAll(PDO::FETCH_COLUMN);

        // Set Session
        $_SESSION['user_id'] = $user['user_id'];
        $_SESSION['shop_id'] = $user['shop_id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['roles'] = $roles;

        // Return success
        send_json([
            'message' => 'Login successful',
            'user' => [
                'user_id' => $user['user_id'],
                'full_name' => $user['full_name'],
                'shop_id' => $user['shop_id'],
                'roles' => $roles
            ]
        ]);
    } else {
        send_error('Invalid username or password', 401);
    }
} catch (PDOException $e) {
    send_error('Database error: ' . $e->getMessage(), 500);
}
?>
