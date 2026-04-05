USE safeturn;

INSERT INTO patients (bed_number, patient_name, risk_level, last_turn_time, next_turn_due) VALUES
('101', 'Ava Thomas', 'High', UTC_TIMESTAMP() - INTERVAL 95 MINUTE, UTC_TIMESTAMP() + INTERVAL 25 MINUTE),
('102', 'Noah Patel', 'Medium', UTC_TIMESTAMP() - INTERVAL 160 MINUTE, UTC_TIMESTAMP() + INTERVAL 20 MINUTE),
('103', 'Mia Johnson', 'Low', UTC_TIMESTAMP() - INTERVAL 210 MINUTE, UTC_TIMESTAMP() + INTERVAL 30 MINUTE),
('104', 'Lucas Brown', 'High', UTC_TIMESTAMP() - INTERVAL 140 MINUTE, UTC_TIMESTAMP() - INTERVAL 20 MINUTE),
('105', 'Emma Wilson', 'Medium', UTC_TIMESTAMP() - INTERVAL 40 MINUTE, UTC_TIMESTAMP() + INTERVAL 140 MINUTE),
('106', 'Ethan Garcia', 'Low', UTC_TIMESTAMP() - INTERVAL 200 MINUTE, UTC_TIMESTAMP() + INTERVAL 45 MINUTE)
ON DUPLICATE KEY UPDATE
    patient_name = VALUES(patient_name),
    risk_level = VALUES(risk_level),
    last_turn_time = VALUES(last_turn_time),
    next_turn_due = VALUES(next_turn_due);