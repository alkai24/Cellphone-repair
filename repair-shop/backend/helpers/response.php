<?php
// backend/helpers/response.php

function apply_cors(string $methods = 'GET, POST, PATCH, PUT, DELETE, OPTIONS'): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
    ];
    if (in_array($origin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: $origin");
    }
    header('Access-Control-Allow-Credentials: true');
    header("Access-Control-Allow-Methods: $methods");
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

function send_json($data, int $status_code = 200): void {
    http_response_code($status_code);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function send_error(string $message, int $status_code = 400): void {
    send_json(['error' => $message], $status_code);
}

function log_activity(PDO $pdo, ?int $userId, string $action, string $tableName, int $recordId): void {
    if (!$userId) return;
    try {
        $stmt = $pdo->prepare('INSERT INTO activity_log (user_id, action, table_name, record_id) VALUES (?, ?, ?, ?)');
        $stmt->execute([$userId, $action, $tableName, $recordId]);
    } catch (\Throwable $e) {
        // Non-fatal audit logging failure
    }
}
