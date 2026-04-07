<?php
declare(strict_types=1);

function safeTurnLoadEnvFile(): void
{
    $envFile = __DIR__ . '/../.env';

    if (!is_file($envFile)) {
        return;
    }

    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);

        if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
            continue;
        }

        [$name, $value] = explode('=', $trimmed, 2);
        $name = trim($name);
        $value = trim($value);

        if ($name === '') {
            continue;
        }

        $firstCharacter = $value[0] ?? '';
        $lastCharacter = $value !== '' ? $value[strlen($value) - 1] : '';
        if (($firstCharacter === '"' && $lastCharacter === '"') || ($firstCharacter === '\'' && $lastCharacter === '\'')) {
            $value = substr($value, 1, -1);
        }

        putenv($name . '=' . $value);
        $_ENV[$name] = $value;
        $_SERVER[$name] = $value;
    }
}

safeTurnLoadEnvFile();

date_default_timezone_set('UTC');

function safeTurnConfig(): array
{
    return [
        'db_host' => getenv('SAFETURN_DB_HOST') ?: '127.0.0.1',
        'db_name' => getenv('SAFETURN_DB_NAME') ?: 'safeturn',
        'db_user' => getenv('SAFETURN_DB_USER') ?: 'root',
        'db_pass' => getenv('SAFETURN_DB_PASS') ?: '',
        'db_charset' => 'utf8mb4',
        'risk_intervals' => [
            'High' => 120,
            'Medium' => 180,
            'Low' => 240,
        ],
    ];
}

function safeTurnSendCorsHeaders(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: ' . ($origin !== '' ? $origin : '*'));
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, Accept');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function safeTurnJsonResponse(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function safeTurnDatabase(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = safeTurnConfig();
    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=%s',
        $config['db_host'],
        $config['db_name'],
        $config['db_charset']
    );

    $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    $pdo->exec("SET time_zone = '+00:00'");

    return $pdo;
}

function safeTurnRequestBody(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    if (str_contains($contentType, 'application/json')) {
        $payload = json_decode((string) file_get_contents('php://input'), true);
        return is_array($payload) ? $payload : [];
    }

    return $_POST;
}

function safeTurnBearerToken(): string
{
    $authorizationHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';

    if ($authorizationHeader === '' && function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            $authorizationHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
        }
    }

    if ($authorizationHeader === '') {
        $authorizationHeader = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    }

    if (stripos($authorizationHeader, 'Bearer ') === 0) {
        return trim(substr($authorizationHeader, 7));
    }

    return trim($authorizationHeader);
}

function safeTurnFormatTimestamp(?string $value): ?string
{
    if ($value === null || $value === '') {
        return null;
    }

    $dateTime = new DateTimeImmutable($value, new DateTimeZone('UTC'));
    return $dateTime->format(DATE_ATOM);
}

function safeTurnRiskInterval(string $riskLevel): int
{
    $config = safeTurnConfig();

    return $config['risk_intervals'][$riskLevel] ?? 180;
}

function safeTurnPatientInterval(array $patient): int
{
    $customInterval = isset($patient['custom_turn_interval_minutes'])
        ? (int) $patient['custom_turn_interval_minutes']
        : 0;

    if ($customInterval > 0) {
        return $customInterval;
    }

    return safeTurnRiskInterval((string) ($patient['risk_level'] ?? 'Medium'));
}

function safeTurnPatientState(array $patient, DateTimeImmutable $now): array
{
    $nextTurnDue = safeTurnFormatTimestamp($patient['next_turn_due'] ?? null);
    $lastTurnTime = safeTurnFormatTimestamp($patient['last_turn_time'] ?? null);
    $nextTurnDueDate = $nextTurnDue ? new DateTimeImmutable($nextTurnDue) : null;
    $secondsRemaining = $nextTurnDueDate ? $nextTurnDueDate->getTimestamp() - $now->getTimestamp() : null;

    $status = 'green';
    if ($secondsRemaining !== null && $secondsRemaining <= 0) {
        $status = 'red';
    } elseif ($secondsRemaining !== null && $secondsRemaining <= 15 * 60) {
        $status = 'yellow';
    }

    return [
        'id' => (int) $patient['id'],
        'bed_number' => (string) $patient['bed_number'],
        'patient_name' => (string) $patient['patient_name'],
        'risk_level' => (string) $patient['risk_level'],
        'custom_turn_interval_minutes' => isset($patient['custom_turn_interval_minutes']) ? (int) $patient['custom_turn_interval_minutes'] : null,
        'last_turn_time' => $lastTurnTime,
        'next_turn_due' => $nextTurnDue,
        'turn_interval_minutes' => safeTurnPatientInterval($patient),
        'status' => $status,
        'time_remaining_seconds' => $secondsRemaining,
        'is_overdue' => $status === 'red',
    ];
}