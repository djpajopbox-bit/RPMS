-- PROVISIONAL RPM schema for this starter project.
-- Compare with your group's original db_project.sql and adjust names/columns before running.
CREATE TABLE IF NOT EXISTS patient (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL
);

CREATE TABLE IF NOT EXISTS device (
  id SERIAL PRIMARY KEY,
  device_type VARCHAR(80) NOT NULL,
  serial_number VARCHAR(80) UNIQUE
);

CREATE TABLE IF NOT EXISTS vital_reading (
  id SERIAL PRIMARY KEY,
  patient_id INT NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  device_id INT REFERENCES device(id) ON DELETE SET NULL,
  heart_rate INT NOT NULL CHECK (heart_rate BETWEEN 1 AND 300),
  spo2 NUMERIC(5,2) NOT NULL CHECK (spo2 BETWEEN 0 AND 100),
  temperature NUMERIC(4,1) NOT NULL CHECK (temperature BETWEEN 25 AND 45),
  recorded_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vital_reading_patient_recorded ON vital_reading(patient_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_vital_reading_device_recorded ON vital_reading(device_id, recorded_at DESC);

ALTER TABLE patient ENABLE ROW LEVEL SECURITY;
ALTER TABLE device ENABLE ROW LEVEL SECURITY;
ALTER TABLE vital_reading ENABLE ROW LEVEL SECURITY;

-- Import your own patient, device, and vital_reading data after creating the tables.
-- The assignment requires at least 15 realistic rows in the major table.
