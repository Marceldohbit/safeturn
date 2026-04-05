<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

safeTurnSendCorsHeaders();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    safeTurnJsonResponse(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

try {
    $pdo = safeTurnDatabase();
    $statement = $pdo->query('SELECT id, bed_number, patient_name, risk_level, last_turn_time, next_turn_due FROM patients ORDER BY CAST(bed_number AS UNSIGNED), bed_number');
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
        'message' => 'Unable to load patients.',
        'error' => $exception->getMessage(),
    ], 500);
}