<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

safeTurnSendCorsHeaders();

if (($_SERVER['REQUEST_METHOD'] ?? 'POST') !== 'POST') {
    safeTurnJsonResponse(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

try {
    $body = safeTurnRequestBody();
    $patientId = isset($body['id']) ? (int) $body['id'] : 0;

    if ($patientId <= 0) {
        safeTurnJsonResponse(['ok' => false, 'message' => 'A valid patient id is required.'], 422);
    }

    $pdo = safeTurnDatabase();
    $select = $pdo->prepare('SELECT id, bed_number, patient_name, risk_level, custom_turn_interval_minutes, last_turn_time, next_turn_due FROM patients WHERE id = :id LIMIT 1');
    $select->execute(['id' => $patientId]);
    $patient = $select->fetch();

    if (!$patient) {
        safeTurnJsonResponse(['ok' => false, 'message' => 'Patient not found.'], 404);
    }

    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $turnIntervalMinutes = safeTurnPatientInterval($patient);
    $nextTurnDue = $now->modify('+' . $turnIntervalMinutes . ' minutes');
    $update = $pdo->prepare('UPDATE patients SET last_turn_time = :last_turn_time, next_turn_due = :next_turn_due WHERE id = :id');
    $update->execute([
        'last_turn_time' => $now->format('Y-m-d H:i:s'),
        'next_turn_due' => $nextTurnDue->format('Y-m-d H:i:s'),
        'id' => $patientId,
    ]);

    $patient['last_turn_time'] = $now->format(DATE_ATOM);
    $patient['next_turn_due'] = $nextTurnDue->format(DATE_ATOM);

    safeTurnJsonResponse([
        'ok' => true,
        'message' => sprintf('Turn confirmed for bed %s.', $patient['bed_number']),
        'patient' => safeTurnPatientState($patient, $now),
    ]);
} catch (Throwable $exception) {
    safeTurnJsonResponse([
        'ok' => false,
        'message' => 'Unable to confirm the turn.',
        'error' => $exception->getMessage(),
    ], 500);
}