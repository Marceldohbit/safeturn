<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

safeTurnSendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    safeTurnJsonResponse(['error' => 'Method not allowed'], 405);
}

$body = safeTurnRequestBody();
$email = trim($body['email'] ?? '');
$password = $body['password'] ?? '';

// Validation
if (empty($email) || empty($password)) {
    safeTurnJsonResponse(['error' => 'Email and password are required'], 400);
}

$db = safeTurnDatabase();

// Get user
$stmt = $db->prepare(
    'SELECT u.id, u.email, u.password_hash, u.full_name, u.status, 
            u.role_id, r.name as role_name
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.email = ?'
);
$stmt->execute([$email]);

if ($stmt->rowCount() === 0) {
    safeTurnJsonResponse(['error' => 'Invalid email or password'], 401);
}

$user = $stmt->fetch();

// Verify password
if (!password_verify($password, $user['password_hash'])) {
    safeTurnJsonResponse(['error' => 'Invalid email or password'], 401);
}

// Check if user is approved
if ($user['status'] !== 'approved') {
    safeTurnJsonResponse([
        'error' => 'Your account is ' . $user['status'] . ' and cannot be used yet. Please wait for admin approval.'
    ], 403);
}

// Generate session token
$token = bin2hex(random_bytes(32));
$expiresAt = new DateTime('UTC');
$expiresAt->add(new DateInterval('P7D')); // 7 days

// Create session
$stmt = $db->prepare(
    'INSERT INTO sessions (user_id, token, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?)'
);
$stmt->execute([
    $user['id'],
    $token,
    $_SERVER['REMOTE_ADDR'] ?? '',
    $_SERVER['HTTP_USER_AGENT'] ?? '',
    $expiresAt->format('Y-m-d H:i:s'),
]);

// Update last login
$stmt = $db->prepare('UPDATE users SET last_login = UTC_TIMESTAMP() WHERE id = ?');
$stmt->execute([$user['id']]);

safeTurnJsonResponse([
    'success' => true,
    'message' => 'Login successful',
    'token' => $token,
    'user' => [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'full_name' => $user['full_name'],
        'role' => $user['role_name'],
        'status' => $user['status'],
    ],
], 200);
