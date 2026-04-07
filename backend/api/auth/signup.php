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
$full_name = trim($body['full_name'] ?? '');
$role = trim($body['role'] ?? 'nurse');

// Validation
if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    safeTurnJsonResponse(['error' => 'Invalid email format'], 400);
}

if (empty($password) || strlen($password) < 4) {
    safeTurnJsonResponse(['error' => 'Password must be at least 4 characters'], 400);
}

if (empty($full_name)) {
    safeTurnJsonResponse(['error' => 'Full name is required'], 400);
}

// Check if email already exists
$db = safeTurnDatabase();
$stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
$stmt->execute([$email]);

if ($stmt->rowCount() > 0) {
    safeTurnJsonResponse(['error' => 'Email already registered'], 409);
}

// Get role id
$roleMap = [
    'doctor' => 2,
    'nurse' => 3,
    'staff' => 4,
];

$roleId = $roleMap[$role] ?? 3; // Default to nurse

// Hash password
$passwordHash = password_hash($password, PASSWORD_BCRYPT);

// Create user with pending status
try {
    $stmt = $db->prepare(
        'INSERT INTO users (email, password_hash, full_name, role_id, status) 
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$email, $passwordHash, $full_name, $roleId, 'pending']);

    $userId = (int) $db->lastInsertId();

    safeTurnJsonResponse([
        'success' => true,
        'message' => 'Signup successful. Your account is pending admin approval.',
        'user' => [
            'id' => $userId,
            'email' => $email,
            'full_name' => $full_name,
            'role' => $role,
            'status' => 'pending',
        ],
    ], 201);
} catch (PDOException $e) {
    safeTurnJsonResponse(['error' => 'Database error: ' . $e->getMessage()], 500);
}
