const numberInRange = (value, min, max) => value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;

export function validateVitalReading(body) {
  const errors = [];
  if (!Number.isInteger(Number(body.patient_id)) || Number(body.patient_id) <= 0) errors.push('Choose a valid patient.');
  if (body.device_id && (!Number.isInteger(Number(body.device_id)) || Number(body.device_id) <= 0)) errors.push('Choose a valid device.');
  if (!numberInRange(body.heart_rate, 1, 300)) errors.push('Heart rate must be between 1 and 300 bpm.');
  if (!numberInRange(body.spo2, 0, 100)) errors.push('SpO₂ must be between 0 and 100%.');
  if (!numberInRange(body.temperature, 25, 45)) errors.push('Temperature must be between 25 and 45 °C.');
  if (!body.recorded_at || Number.isNaN(Date.parse(body.recorded_at))) errors.push('Enter a valid reading date and time.');
  return errors;
}

export function validId(value) {
  return /^\d+$/.test(String(value)) && Number(value) > 0;
}
export function validatePatient(body) {
  const errors = [];

  const firstName = String(body.first_name || '').trim();
  const lastName = String(body.last_name || '').trim();

  if (!firstName) {
    errors.push('First name is required.');
  } else if (firstName.length > 60) {
    errors.push('First name must not exceed 60 characters.');
  }

  if (!lastName) {
    errors.push('Last name is required.');
  } else if (lastName.length > 60) {
    errors.push('Last name must not exceed 60 characters.');
  }

  return errors;
}