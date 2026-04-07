<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

safeTurnSendCorsHeaders();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = safeTurnDatabase();

    if ($method === 'POST') {
        $body = safeTurnRequestBody();
        $bedNumber = trim((string) ($body['bed_number'] ?? ''));
        $patientName = trim((string) ($body['patient_name'] ?? ''));
        $riskLevel = trim((string) ($body['risk_level'] ?? 'Medium'));
        $customInterval = isset($body['custom_turn_interval_minutes']) && $body['custom_turn_interval_minutes'] !== ''
            ? (int) $body['custom_turn_interval_minutes']
            : null;

        if ($bedNumber === '' || $patientName === '') {
            safeTurnJsonResponse(['ok' => false, 'message' => 'Bed number and patient name are required.'], 400);
        }

        if (!in_array($riskLevel, ['High', 'Medium', 'Low'], true)) {
            safeTurnJsonResponse(['ok' => false, 'message' => 'Invalid risk level.'], 400);
        }

        if ($customInterval !== null && $customInterval <= 0) {
            safeTurnJsonResponse(['ok' => false, 'message' => 'Custom minutes must be greater than 0.'], 400);
        }

        $statement = $pdo->prepare('SELECT id FROM patients WHERE bed_number = ?');
        $statement->execute([$bedNumber]);

        if ($statement->fetchColumn() !== false) {
            safeTurnJsonResponse(['ok' => false, 'message' => 'Bed number already in use.'], 409);
        }

        $intervalMinutes = $customInterval ?? safeTurnRiskInterval($riskLevel);
        $nextTurnDue = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        $nextTurnDue = $nextTurnDue->add(new DateInterval('PT' . $intervalMinutes . 'M'));

        $statement = $pdo->prepare(
            'INSERT INTO patients (bed_number, patient_name, risk_level, custom_turn_interval_minutes, next_turn_due)
             VALUES (?, ?, ?, ?, ?)'
        );
        $statement->execute([$bedNumber, $patientName, $riskLevel, $customInterval, $nextTurnDue->format('Y-m-d H:i:s')]);

        safeTurnJsonResponse([
            'ok' => true,
            'message' => 'Patient registered successfully.',
            'data' => [
                'id' => (int) $pdo->lastInsertId(),
                'bed_number' => $bedNumber,
                'patient_name' => $patientName,
                'risk_level' => $riskLevel,
                'custom_turn_interval_minutes' => $customInterval,
                'turn_interval_minutes' => $intervalMinutes,
                'last_turn_time' => null,
                'next_turn_due' => $nextTurnDue->format(DATE_ATOM),
            ],
        ], 201);
    }

    if ($method !== 'GET') {
        safeTurnJsonResponse(['ok' => false, 'message' => 'Method not allowed.'], 405);
    }

    $statement = $pdo->query('SELECT id, bed_number, patient_name, risk_level, custom_turn_interval_minutes, last_turn_time, next_turn_due FROM patients ORDER BY CAST(bed_number AS UNSIGNED), bed_number');
    $rows = $statement->fetchAll();
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));

    $patients = array_map(static fn (array $row) => safeTurnPatientState($row, $now), $rows);

    safeTurnJsonResponse([
        'ok' => true,
        'generated_at' => $now->format(DATE_ATOM),
        'count' => count($patients),
        'data' => $patients,
    ]);
} catch (Throwable $exception) {
    safeTurnJsonResponse([
        'ok' => false,
        'message' => $method === 'POST' ? 'Unable to register patient.' : 'Unable to load patients.',
        'error' => $exception->getMessage(),
    ], 500);
}