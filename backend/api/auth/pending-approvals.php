<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

safeTurnSendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    safeTurnJsonResponse(['error' => 'Method not allowed'], 405);
}

// Verify token and get user
$token = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$token = safeTurnBearerToken();

if (empty($token)) {
    safeTurnJsonResponse(['error' => 'No token provided'], 401);
}

$db = safeTurnDatabase();

// Get user from token
$stmt = $db->prepare(
    'SELECT u.id, u.role_id, r.name as role_name
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     JOIN roles r ON u.role_id = r.id
     WHERE s.token = ? AND s.expires_at > UTC_TIMESTAMP()'
);
$stmt->execute([$token]);

if ($stmt->rowCount() === 0) {
    safeTurnJsonResponse(['error' => 'Invalid or expired token'], 401);
}

$authUser = $stmt->fetch();

// Check if user is admin
if ($authUser['role_name'] !== 'admin') {
    safeTurnJsonResponse(['error' => 'Only admins can view pending approvals'], 403);
}

// Get pending users
$stmt = $db->prepare(
    'SELECT u.id, u.email, u.full_name, r.name as role, u.created_at
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.status = ? AND u.role_id != ?
     ORDER BY u.created_at ASC'
);
$stmt->execute(['pending', 1]); // role_id 1 is admin

$pendingUsers = [];
while ($row = $stmt->fetch()) {
    $pendingUsers[] = [
        'id' => (int) $row['id'],
        'email' => $row['email'],
        'full_name' => $row['full_name'],
        'role' => $row['role'],
        'created_at' => safeTurnFormatTimestamp($row['created_at']),
    ];
}

safeTurnJsonResponse([
    'success' => true,
    'count' => count($pendingUsers),
    'pending_users' => $pendingUsers,
], 200);
