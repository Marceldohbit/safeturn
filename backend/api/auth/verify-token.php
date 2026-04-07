<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

safeTurnSendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    safeTurnJsonResponse(['error' => 'Method not allowed'], 405);
}

// Get token from header
$token = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$token = safeTurnBearerToken();

if (empty($token)) {
    safeTurnJsonResponse(['error' => 'No token provided'], 401);
}

$db = safeTurnDatabase();

// Get user from token
$stmt = $db->prepare(
    'SELECT u.id, u.email, u.full_name, u.status,
            r.name as role, s.expires_at
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     JOIN roles r ON u.role_id = r.id
     WHERE s.token = ? AND s.expires_at > UTC_TIMESTAMP()'
);
$stmt->execute([$token]);

if ($stmt->rowCount() === 0) {
    safeTurnJsonResponse(['error' => 'Invalid or expired token'], 401);
}

$user = $stmt->fetch();

safeTurnJsonResponse([
    'success' => true,
    'user' => [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'full_name' => $user['full_name'],
        'role' => $user['role'],
        'status' => $user['status'],
        'token_expires_at' => safeTurnFormatTimestamp($user['expires_at']),
    ],
], 200);
