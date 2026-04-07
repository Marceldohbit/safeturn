USE safeturn;

ALTER TABLE patients
ADD COLUMN IF NOT EXISTS custom_turn_interval_minutes INT UNSIGNED NULL AFTER risk_level;

-- Insert roles
INSERT INTO roles (name, description) VALUES
('admin', 'Hospital Administrator - Can approve/reject agents'),
('doctor', 'Medical Doctor'),
('nurse', 'Registered Nurse'),
('staff', 'Support Staff')
ON DUPLICATE KEY UPDATE
    description = VALUES(description);

-- Insert admin user (test@gmail.com, password: 1234)
INSERT INTO users (email, password_hash, full_name, role_id, status, approved_at) VALUES
('test@gmail.com', '$2y$12$WfbShYDOjZ5HZn.5o4qTrevjKew455l1qJAEajpb9t9gskfzN7Yaq', 'Admin User', 1, 'approved', UTC_TIMESTAMP())
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    status = VALUES(status),
    approved_at = VALUES(approved_at);

-- Insert nurse users with pending status for approval
INSERT INTO users (email, password_hash, full_name, role_id, status) VALUES
('nurse1@gmail.com', '$2y$12$WfbShYDOjZ5HZn.5o4qTrevjKew455l1qJAEajpb9t9gskfzN7Yaq', 'Nurse One', 3, 'pending'),
('nurse2@gmail.com', '$2y$12$WfbShYDOjZ5HZn.5o4qTrevjKew455l1qJAEajpb9t9gskfzN7Yaq', 'Nurse Two', 3, 'pending'),
('nurse3@gmail.com', '$2y$12$WfbShYDOjZ5HZn.5o4qTrevjKew455l1qJAEajpb9t9gskfzN7Yaq', 'Nurse Three', 3, 'pending')
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    status = VALUES(status);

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