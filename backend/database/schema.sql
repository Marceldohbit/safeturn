CREATE DATABASE IF NOT EXISTS safeturn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE safeturn;

CREATE TABLE IF NOT EXISTS patients (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    bed_number VARCHAR(16) NOT NULL,
    patient_name VARCHAR(120) NOT NULL,
    risk_level ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
    last_turn_time TIMESTAMP NULL DEFAULT NULL,
    next_turn_due TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_bed_number (bed_number),
    KEY idx_next_turn_due (next_turn_due),
    KEY idx_risk_level (risk_level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;