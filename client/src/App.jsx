import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, Bell, ChevronRight, ClipboardList,
  HeartPulse, LayoutDashboard, Plus, Search, ShieldCheck,
  Smartphone, Thermometer, Users, X, Pencil, Trash2,
  Eye, RefreshCw
} from 'lucide-react';
import { api } from './api.js';

const blank = {
  patient_id: '',
  device_id: '',
  heart_rate: '',
  spo2: '',
  temperature: '',
  recorded_at: new Date().toISOString().slice(0, 16)
};

const blankPatient = { first_name: '', last_name: '' };

const prettyDate = value =>
  value ? new Date(value).toLocaleString() : '—';

function App() {
  const [page, setPage] = useState('Dashboard');

  const [rows, setRows] = useState([]);
  const [patients, setPatients] = useState([]);
  const [devices, setDevices] = useState([]);

  const [query, setQuery] = useState('');
  const [patientQuery, setPatientQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blank);
  const [patientForm, setPatientForm] = useState(blankPatient);

  const [fieldErrors, setFieldErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [readings, patientOptions, deviceOptions] =
        await Promise.all([
          api.list(query),
          api.patients(),
          api.devices()
        ]);

      setRows(readings);
      setPatients(patientOptions);
      setDevices(deviceOptions);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const filteredPatients = useMemo(() => {
    const search = patientQuery.toLowerCase().trim();

    return patients.filter(patient =>
      `${patient.first_name} ${patient.last_name}`
        .toLowerCase()
        .includes(search) ||
      String(patient.id).includes(search)
    );
  }, [patients, patientQuery]);

  const stats = useMemo(() => ({
    total: rows.length,
    pulse: rows.length
      ? Math.round(rows.reduce((s, r) => s + Number(r.heart_rate), 0) / rows.length)
      : 0,
    oxygen: rows.length
      ? (rows.reduce((s, r) => s + Number(r.spo2), 0) / rows.length).toFixed(1)
      : '0.0',
    temperature: rows.length
      ? (rows.reduce((s, r) => s + Number(r.temperature), 0) / rows.length).toFixed(1)
      : '0.0'
  }), [rows]);

  // VITAL READING FUNCTIONS

  function openCreate() {
    setForm(blank);
    setFieldErrors([]);
    setModal({ mode: 'create' });
  }

  async function openEdit(row) {
    try {
      const full = await api.detail(row.id);

      setForm({
        patient_id: full.patient_id,
        device_id: full.device_id || '',
        heart_rate: full.heart_rate,
        spo2: full.spo2,
        temperature: full.temperature,
        recorded_at: new Date(full.recorded_at).toISOString().slice(0, 16)
      });

      setFieldErrors([]);
      setModal({ mode: 'edit', id: row.id });
    } catch (e) {
      setError(e.message);
    }
  }

  async function openDetail(row) {
    try {
      const full = await api.detail(row.id);
      setModal({ mode: 'detail', data: full });
    } catch (e) {
      setError(e.message);
    }
  }

  function validate() {
    const errors = [];

    if (!form.patient_id) errors.push('Select a patient.');

    if (!form.heart_rate || Number(form.heart_rate) < 1 || Number(form.heart_rate) > 300) {
      errors.push('Heart rate must be 1–300 bpm.');
    }

    if (form.spo2 === '' || Number(form.spo2) < 0 || Number(form.spo2) > 100) {
      errors.push('SpO₂ must be 0–100%.');
    }

    if (!form.temperature || Number(form.temperature) < 25 || Number(form.temperature) > 45) {
      errors.push('Temperature must be 25–45 °C.');
    }

    if (!form.recorded_at || Number.isNaN(Date.parse(form.recorded_at))) {
      errors.push('Enter a valid date and time.');
    }

    return errors;
  }

  async function submit(e) {
    e.preventDefault();

    const errors = validate();
    setFieldErrors(errors);

    if (errors.length) return;

    setSaving(true);

    const payload = {
      ...form,
      patient_id: Number(form.patient_id),
      device_id: form.device_id ? Number(form.device_id) : null,
      recorded_at: new Date(form.recorded_at).toISOString()
    };

    try {
      if (modal.mode === 'create') {
        await api.create(payload);
      } else {
        await api.update(modal.id, payload);
      }

      setModal(null);
      setNotice(
        modal.mode === 'create'
          ? 'Vital reading added successfully.'
          : 'Vital reading updated successfully.'
      );

      await load();
    } catch (e) {
      setFieldErrors([e.message]);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Delete vital reading #${row.id}? This cannot be undone.`)) {
      return;
    }

    try {
      await api.remove(row.id);
      setNotice('Vital reading deleted.');
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  // PATIENT FUNCTIONS

  function openPatientCreate() {
    setPatientForm(blankPatient);
    setFieldErrors([]);
    setModal({ mode: 'patient-create' });
  }

  function openPatientEdit(patient) {
    setPatientForm({
      first_name: patient.first_name,
      last_name: patient.last_name
    });

    setFieldErrors([]);
    setModal({ mode: 'patient-edit', id: patient.id });
  }

  async function submitPatient(e) {
    e.preventDefault();

    const errors = [];
    const firstName = patientForm.first_name.trim();
    const lastName = patientForm.last_name.trim();

    if (!firstName) errors.push('First name is required.');
    if (!lastName) errors.push('Last name is required.');

    if (firstName.length > 60) {
      errors.push('First name must not exceed 60 characters.');
    }

    if (lastName.length > 60) {
      errors.push('Last name must not exceed 60 characters.');
    }

    setFieldErrors(errors);

    if (errors.length) return;

    setSaving(true);

    try {
      const payload = {
        first_name: firstName,
        last_name: lastName
      };

      if (modal.mode === 'patient-create') {
        await api.createPatient(payload);
        setNotice('Patient added successfully.');
      } else {
        await api.updatePatient(modal.id, payload);
        setNotice('Patient updated successfully.');
      }

      setModal(null);
      await load();
    } catch (e) {
      setFieldErrors([e.message]);
    } finally {
      setSaving(false);
    }
  }

  async function removePatient(patient) {
    if (!window.confirm(
      `Delete patient ${patient.first_name} ${patient.last_name}? This cannot be undone.`
    )) {
      return;
    }

    try {
      await api.deletePatient(patient.id);
      setNotice('Patient deleted successfully.');
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  // NAVIGATION

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Patients', icon: Users },
    { name: 'Vital readings', icon: Activity },
    { name: 'Devices', icon: Smartphone },
    { name: 'Alerts', icon: Bell }
  ];

  const isPatientModal =
    modal?.mode === 'patient-create' ||
    modal?.mode === 'patient-edit';

  return (
    <div className="app-shell">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <HeartPulse size={23} />
          </div>
          <div>
            <strong>PulseCare</strong>
            <span>REMOTE MONITORING</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <a
                key={item.name}
                href="#"
                className={`nav-item ${page === item.name ? 'active' : ''}`}
                onClick={e => {
                  e.preventDefault();
                  setPage(item.name);
                  setError('');
                }}
              >
                <Icon size={18} />
                {item.name}
                {item.name === 'Alerts' && (
                  <span className="nav-count">0</span>
                )}
              </a>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure">
            <ShieldCheck size={18} />
            <div>
              <b>Secure workspace</b>
              <span>Patient data protected</span>
            </div>
          </div>

          <div className="profile">
            <div className="avatar">AD</div>
            <div>
              <b>Administrator</b>
              <span>System manager</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">
          <div className="crumb">
            Workspace <ChevronRight size={14} />
            <b>{page}</b>
          </div>

          <div className="top-actions">
            <span className="live-dot">System online</span>
            <button className="icon-btn" aria-label="Notifications">
              <Bell size={18} />
            </button>
            <div className="avatar small">AD</div>
          </div>
        </header>

        <section className="page-content">

          {notice && (
            <div className="notice success">
              <ShieldCheck size={17} />
              {notice}
              <button onClick={() => setNotice('')} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          )}

          {error && (
            <div className="notice error">
              <AlertCircle size={17} />
              {error}
              <button onClick={() => setError('')} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          )}

          {/* DASHBOARD */}

          {page === 'Dashboard' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">OVERVIEW</div>
                  <h1>Monitoring dashboard</h1>
                  <p>Track patient vital signs and manage incoming readings.</p>
                </div>

                <button className="primary-btn" onClick={openCreate}>
                  <Plus size={17} /> Add vital reading
                </button>
              </div>

              <div className="stat-grid">
                <Stat icon={<ClipboardList />} label="Total readings" value={stats.total} note="Records in current results" tone="blue" />
                <Stat icon={<HeartPulse />} label="Average heart rate" value={`${stats.pulse} bpm`} note="Across current results" tone="pink" />
                <Stat icon={<Activity />} label="Average SpO₂" value={`${stats.oxygen}%`} note="Oxygen saturation" tone="green" />
                <Stat icon={<Thermometer />} label="Average temperature" value={`${stats.temperature} °C`} note="Body temperature" tone="orange" />
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recent vital readings</h2>
                    <p>View, search, and manage patient measurements.</p>
                  </div>

                  <button className="refresh-btn" onClick={load}>
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                <div className="toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search patient name or reading ID..."
                    />
                  </div>

                  <span className="result-count">
                    {rows.length} {rows.length === 1 ? 'record' : 'records'}
                  </span>
                </div>

                <ReadingTable
                  rows={rows}
                  loading={loading}
                  openDetail={openDetail}
                  openEdit={openEdit}
                  remove={remove}
                />
              </section>
            </>
          )}

          {/* PATIENTS PAGE */}

          {page === 'Patients' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PATIENT MANAGEMENT</div>
                  <h1>Patients</h1>
                  <p>Add, view, update, and manage patient records.</p>
                </div>

                <button className="primary-btn" onClick={openPatientCreate}>
                  <Plus size={17} /> Add patient
                </button>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Patient records</h2>
                    <p>Manage registered patients in your system.</p>
                  </div>

                  <button className="refresh-btn" onClick={load}>
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                <div className="toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      value={patientQuery}
                      onChange={e => setPatientQuery(e.target.value)}
                      placeholder="Search patient name or ID..."
                    />
                  </div>

                  <span className="result-count">
                    {filteredPatients.length} {filteredPatients.length === 1 ? 'patient' : 'patients'}
                  </span>
                </div>

                {loading ? (
                  <div className="state">
                    <div className="spinner" />
                    Loading patients...
                  </div>
                ) : filteredPatients.length === 0 ? (
                  <div className="state">
                    <Users size={30} />
                    <b>No patients found</b>
                    <span>Add a patient or try another search.</span>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Patient ID</th>
                          <th>First name</th>
                          <th>Last name</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredPatients.map(patient => (
                          <tr key={patient.id}>
                            <td>
                              <div className="patient-cell">
                                <div className="patient-avatar">
                                  {(patient.first_name[0] || '') + (patient.last_name[0] || '')}
                                </div>
                                <div>
                                  <b>{patient.first_name} {patient.last_name}</b>
                                  <span>Registered patient</span>
                                </div>
                              </div>
                            </td>

                            <td>#{patient.id}</td>
                            <td>{patient.first_name}</td>
                            <td>{patient.last_name}</td>

                            <td>
                              <div className="row-actions">
                                <button
                                  title="Edit patient"
                                  aria-label="Edit patient"
                                  onClick={() => openPatientEdit(patient)}
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="danger-action"
                                  title="Delete patient"
                                  aria-label="Delete patient"
                                  onClick={() => removePatient(patient)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* VITAL READINGS PAGE */}

          {page === 'Vital readings' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">RECORD MANAGEMENT</div>
                  <h1>Vital readings</h1>
                  <p>View and manage patient vital sign measurements.</p>
                </div>

                <button className="primary-btn" onClick={openCreate}>
                  <Plus size={17} /> Add vital reading
                </button>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>All vital readings</h2>
                    <p>Search and manage recorded measurements.</p>
                  </div>

                  <button className="refresh-btn" onClick={load}>
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                <div className="toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search patient name or reading ID..."
                    />
                  </div>

                  <span className="result-count">{rows.length} records</span>
                </div>

                <ReadingTable
                  rows={rows}
                  loading={loading}
                  openDetail={openDetail}
                  openEdit={openEdit}
                  remove={remove}
                />
              </section>
            </>
          )}

          {/* DEVICES PAGE */}

          {page === 'Devices' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">DEVICE MANAGEMENT</div>
                  <h1>Devices</h1>
                  <p>View devices registered in the monitoring system.</p>
                </div>

                <button className="refresh-btn" onClick={load}>
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Registered devices</h2>
                    <p>Available monitoring devices.</p>
                  </div>
                  <span className="result-count">{devices.length} devices</span>
                </div>

                {loading ? (
                  <div className="state">
                    <div className="spinner" />
                    Loading devices...
                  </div>
                ) : devices.length === 0 ? (
                  <div className="state">
                    <Smartphone size={30} />
                    <b>No devices found</b>
                    <span>No devices have been registered yet.</span>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Device ID</th>
                          <th>Device type</th>
                          <th>Serial number</th>
                        </tr>
                      </thead>
                      <tbody>
                        {devices.map(device => (
                          <tr key={device.id}>
                            <td>#{device.id}</td>
                            <td><b>{device.device_type}</b></td>
                            <td>{device.serial_number || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ALERTS PAGE */}

          {page === 'Alerts' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">SYSTEM NOTIFICATIONS</div>
                  <h1>Alerts</h1>
                  <p>Monitoring alerts and notifications.</p>
                </div>
              </div>

              <section className="panel">
                <div className="state">
                  <ShieldCheck size={30} />
                  <b>No alerts available</b>
                  <span>There are currently no alerts to display.</span>
                </div>
              </section>
            </>
          )}

          <footer>
            PulseCare RPM <span>•</span> Remote Patient Monitoring
            <span className="footer-right">Secure clinical data workspace</span>
          </footer>

        </section>
      </main>

      {/* MODALS */}

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-head">
              <div>
                <div className="eyebrow">
                  {isPatientModal
                    ? 'PATIENT MANAGEMENT'
                    : modal.mode === 'detail'
                      ? 'RECORD DETAILS'
                      : 'VITALS MANAGEMENT'}
                </div>

                <h2 id="modal-title">
                  {modal.mode === 'patient-create'
                    ? 'Add patient'
                    : modal.mode === 'patient-edit'
                      ? 'Edit patient'
                      : modal.mode === 'create'
                        ? 'Add vital reading'
                        : modal.mode === 'edit'
                          ? 'Edit vital reading'
                          : `Vital reading #${modal.data.id}`}
                </h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setModal(null)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            {isPatientModal ? (
              <form onSubmit={submitPatient} noValidate>
                <div className="form-grid">
                  <label>
                    First name
                    <input
                      type="text"
                      maxLength="60"
                      required
                      value={patientForm.first_name}
                      onChange={e =>
                        setPatientForm({
                          ...patientForm,
                          first_name: e.target.value
                        })
                      }
                      placeholder="Enter first name"
                    />
                  </label>

                  <label>
                    Last name
                    <input
                      type="text"
                      maxLength="60"
                      required
                      value={patientForm.last_name}
                      onChange={e =>
                        setPatientForm({
                          ...patientForm,
                          last_name: e.target.value
                        })
                      }
                      placeholder="Enter last name"
                    />
                  </label>
                </div>

                {fieldErrors.length > 0 && (
                  <div className="form-errors" role="alert">
                    {fieldErrors.map((err, index) => (
                      <div key={index}>{err}</div>
                    ))}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? 'Saving...'
                      : modal.mode === 'patient-create'
                        ? 'Save patient'
                        : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : modal.mode === 'detail' ? (
              <>
                <div className="detail-grid">
                  {[
                    ['Patient', modal.data.patient_name],
                    ['Device', modal.data.device_type || 'Not assigned'],
                    ['Heart rate', `${modal.data.heart_rate} bpm`],
                    ['SpO₂', `${modal.data.spo2}%`],
                    ['Temperature', `${modal.data.temperature} °C`],
                    ['Recorded at', prettyDate(modal.data.recorded_at)]
                  ].map(([key, value]) => (
                    <div className="detail-item" key={key}>
                      <span>{key}</span>
                      <b>{value}</b>
                    </div>
                  ))}
                </div>

                <div className="modal-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => setModal(null)}
                  >
                    Close
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className="form-grid">
                  <label>
                    Patient
                    <select
                      required
                      value={form.patient_id}
                      onChange={e =>
                        setForm({ ...form, patient_id: e.target.value })
                      }
                    >
                      <option value="">Select patient</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.first_name} {p.last_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Device
                    <select
                      value={form.device_id}
                      onChange={e =>
                        setForm({ ...form, device_id: e.target.value })
                      }
                    >
                      <option value="">No device / optional</option>
                      {devices.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.device_type} {d.serial_number ? `· ${d.serial_number}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Heart rate (bpm)
                    <input
                      type="number"
                      min="1"
                      max="300"
                      required
                      value={form.heart_rate}
                      onChange={e =>
                        setForm({ ...form, heart_rate: e.target.value })
                      }
                      placeholder="e.g. 78"
                    />
                  </label>

                  <label>
                    SpO₂ (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      value={form.spo2}
                      onChange={e =>
                        setForm({ ...form, spo2: e.target.value })
                      }
                      placeholder="e.g. 98"
                    />
                  </label>

                  <label>
                    Temperature (°C)
                    <input
                      type="number"
                      min="25"
                      max="45"
                      step="0.1"
                      required
                      value={form.temperature}
                      onChange={e =>
                        setForm({ ...form, temperature: e.target.value })
                      }
                      placeholder="e.g. 36.7"
                    />
                  </label>

                  <label>
                    Recorded at
                    <input
                      type="datetime-local"
                      required
                      value={form.recorded_at}
                      onChange={e =>
                        setForm({ ...form, recorded_at: e.target.value })
                      }
                    />
                  </label>
                </div>

                {fieldErrors.length > 0 && (
                  <div className="form-errors" role="alert">
                    {fieldErrors.map((err, index) => (
                      <div key={index}>{err}</div>
                    ))}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? 'Saving...'
                      : modal.mode === 'create'
                        ? 'Save reading'
                        : 'Save changes'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

    </div>
  );
}

function ReadingTable({ rows, loading, openDetail, openEdit, remove }) {
  if (loading) {
    return (
      <div className="state">
        <div className="spinner" />
        Loading vital readings...
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="state">
        <ClipboardList size={30} />
        <b>No vital readings found</b>
        <span>Add a reading or try another search.</span>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Patient</th>
            <th>Heart rate</th>
            <th>SpO₂</th>
            <th>Temperature</th>
            <th>Device</th>
            <th>Recorded</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {rows.map(row => (
            <tr key={row.id}>
              <td>
                <div className="patient-cell">
                  <div className="patient-avatar">
                    {(row.patient_name || 'P')
                      .split(' ')
                      .map(x => x[0])
                      .slice(0, 2)
                      .join('')}
                  </div>

                  <div>
                    <b>{row.patient_name}</b>
                    <span>Reading #{row.id}</span>
                  </div>
                </div>
              </td>

              <td><b>{row.heart_rate}</b> <small>bpm</small></td>

              <td>
                <span className={`metric-pill ${Number(row.spo2) < 95 ? 'warning' : 'normal'}`}>
                  {row.spo2}%
                </span>
              </td>

              <td>{row.temperature} °C</td>
              <td>{row.device_type || '—'}</td>
              <td>{prettyDate(row.recorded_at)}</td>

              <td>
                <div className="row-actions">
                  <button
                    title="View"
                    aria-label="View"
                    onClick={() => openDetail(row)}
                  >
                    <Eye size={16} />
                  </button>

                  <button
                    title="Edit"
                    aria-label="Edit"
                    onClick={() => openEdit(row)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="danger-action"
                    title="Delete"
                    aria-label="Delete"
                    onClick={() => remove(row)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stat({ icon, label, value, note, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}

export default App;
