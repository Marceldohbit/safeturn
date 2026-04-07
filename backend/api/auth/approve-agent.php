<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

safeTurnSendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    safeTurnJsonResponse(['error' => 'Method not allowed'], 405);
}

// Verify token and get user
$token = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$token = safeTurnBearerToken();

if (empty($token)) {
    safeTurnJsonResponse(['error' => 'No token provided'], 401);
}

$body = safeTurnRequestBody();
$userId = (int) ($body['user_id'] ?? 0);
$action = trim($body['action'] ?? ''); // approve or reject
$rejectionReason = trim($body['reason'] ?? '');

// Validation
if ($userId <= 0) {
    safeTurnJsonResponse(['error' => 'Invalid user ID'], 400);
}

if (!in_array($action, ['approve', 'reject'], true)) {
    safeTurnJsonResponse(['error' => 'Action must be approve or reject'], 400);
}

if ($action === 'reject' && empty($rejectionReason)) {
    safeTurnJsonResponse(['error' => 'Rejection reason is required'], 400);
}

$db = safeTurnDatabase();

// Get admin user from token
$stmt = $db->prepare(
    'SELECT u.id, r.name as role_name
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
    safeTurnJsonResponse(['error' => 'Only admins can approve agents'], 403);
}

// Get user to approve
$stmt = $db->prepare('SELECT id, status FROM users WHERE id = ?');
$stmt->execute([$userId]);

if ($stmt->rowCount() === 0) {
    safeTurnJsonResponse(['error' => 'User not found'], 404);
}

$user = $stmt->fetch();

if ($user['status'] !== 'pending') {
    safeTurnJsonResponse(['error' => 'User is not pending approval'], 400);
}

// Update user status
$newStatus = $action === 'approve' ? 'approved' : 'rejected';

$stmt = $db->prepare(
    'UPDATE users 
     SET status = ?, 
         approved_by = ?, 
         approved_at = UTC_TIMESTAMP(),
         rejection_reason = ?
     WHERE id = ?'
);
$stmt->execute([$newStatus, $authUser['id'], $action === 'reject' ? $rejectionReason : null, $userId]);

$message = $action === 'approve' 
    ? 'Agent approved successfully' 
    : 'Agent rejected';

safeTurnJsonResponse([
    'success' => true,
    'message' => $message,
    'user_id' => $userId,
    'status' => $newStatus,
], 200);
