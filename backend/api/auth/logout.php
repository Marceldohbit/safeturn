<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

safeTurnSendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    safeTurnJsonResponse(['error' => 'Method not allowed'], 405);
}

$token = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$token = safeTurnBearerToken();

if (empty($token)) {
    safeTurnJsonResponse(['error' => 'No token provided'], 401);
}

$db = safeTurnDatabase();

// Delete session
$stmt = $db->prepare('DELETE FROM sessions WHERE token = ?');
$stmt->execute([$token]);

if ($stmt->rowCount() === 0) {
    safeTurnJsonResponse(['error' => 'Invalid token'], 401);
}

safeTurnJsonResponse([
    'success' => true,
    'message' => 'Logged out successfully',
], 200);
