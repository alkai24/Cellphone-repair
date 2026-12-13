<?php
// backend/api/logout.php
require_once '../helpers/response.php';
apply_cors('POST, OPTIONS');

session_start();
$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params['path'],
        $params['domain'],
        $params['secure'],
        $params['httponly']
    );
}

session_destroy();
send_json(['message' => 'Signed out successfully']);
