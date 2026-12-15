import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import pool from './db.js';
import {
  validateVitalReading,
  validatePatient,
  validId
} from './validation.js';

const app = express();
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'https://rpms-frontend-bice.vercel.app'
  ]
}));

app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { console.error(error); res.status(500).json({ error: 'Database connection failed' }); }
});

// Lookup endpoints: these tables are read-only in this project.
app.get('/api/patients', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, first_name, last_name FROM patient ORDER BY last_name, first_name');
    res.json(rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load patients' }); }
});
app.get('/api/devices', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, device_type, serial_number FROM device ORDER BY id');
    res.json(rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load devices' }); }
});

// Get one patient
app.get('/api/patients/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid patient ID' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT * FROM patient WHERE id = $1',
      [Number(req.params.id)]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load patient' });
  }
});

// Add patient
app.post('/api/patients', async (req, res) => {
  const errors = validatePatient(req.body);

  if (errors.length) {
    return res.status(400).json({ error: 'Invalid patient data', errors });
  }

  const firstName = req.body.first_name.trim();
  const lastName = req.body.last_name.trim();

  try {
    const { rows } = await pool.query(
      `INSERT INTO patient (first_name, last_name)
       VALUES ($1, $2)
       RETURNING *`,
      [firstName, lastName]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not create patient' });
  }
});

// Update patient
app.put('/api/patients/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid patient ID' });
  }

  const errors = validatePatient(req.body);

  if (errors.length) {
    return res.status(400).json({ error: 'Invalid patient data', errors });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE patient
       SET first_name = $1, last_name = $2
       WHERE id = $3
       RETURNING *`,
      [
        req.body.first_name.trim(),
        req.body.last_name.trim(),
        Number(req.params.id)
      ]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not update patient' });
  }
});

// Delete patient
app.delete('/api/patients/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid patient ID' });
  }

  try {
    const result = await pool.query(
      'DELETE FROM patient WHERE id = $1',
      [Number(req.params.id)]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not delete patient' });
  }
});


app.get('/api/vital-readings', async (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  try {
    const { rows } = await pool.query(
      `SELECT vr.id, vr.patient_id, vr.device_id, vr.heart_rate, vr.spo2, vr.temperature, vr.recorded_at,
              p.first_name || ' ' || p.last_name AS patient_name,
              d.device_type, d.serial_number
       FROM vital_reading vr
       JOIN patient p ON p.id = vr.patient_id
       LEFT JOIN device d ON d.id = vr.device_id
       WHERE ($1 = '%%' OR p.first_name ILIKE $1 OR p.last_name ILIKE $1 OR CAST(vr.id AS TEXT) ILIKE $1)
       ORDER BY vr.recorded_at DESC`, [q]);
    res.json(rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load vital readings' }); }
});

app.get('/api/vital-readings/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid reading ID' });
  try {
    const { rows } = await pool.query(
      `SELECT vr.*, p.first_name || ' ' || p.last_name AS patient_name, d.device_type, d.serial_number
       FROM vital_reading vr JOIN patient p ON p.id = vr.patient_id
       LEFT JOIN device d ON d.id = vr.device_id WHERE vr.id = $1`, [Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({ error: 'Vital reading not found' });
    res.json(rows[0]);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load this reading' }); }
});

app.post('/api/vital-readings', async (req, res) => {
  const errors = validateVitalReading(req.body);
  if (errors.length) return res.status(400).json({ error: 'Please fix the highlighted fields', errors });
  const { patient_id, device_id, heart_rate, spo2, temperature, recorded_at } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO vital_reading (patient_id, device_id, heart_rate, spo2, temperature, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [Number(patient_id), device_id ? Number(device_id) : null, Number(heart_rate), Number(spo2), Number(temperature), recorded_at]);
    res.status(201).json(rows[0]);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not create vital reading' }); }
});

app.put('/api/vital-readings/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid reading ID' });
  const errors = validateVitalReading(req.body);
  if (errors.length) return res.status(400).json({ error: 'Please fix the highlighted fields', errors });
  const { patient_id, device_id, heart_rate, spo2, temperature, recorded_at } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE vital_reading SET patient_id=$1, device_id=$2, heart_rate=$3, spo2=$4,
       temperature=$5, recorded_at=$6 WHERE id=$7 RETURNING *`,
      [Number(patient_id), device_id ? Number(device_id) : null, Number(heart_rate), Number(spo2), Number(temperature), recorded_at, Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({ error: 'Vital reading not found' });
    res.json(rows[0]);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not update vital reading' }); }
});

app.delete('/api/vital-readings/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid reading ID' });
  try {
    const result = await pool.query('DELETE FROM vital_reading WHERE id = $1', [Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ error: 'Vital reading not found' });
    res.status(204).end();
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not delete vital reading' }); }
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`RPM API running at http://localhost:${port}`));
}
export default app;
