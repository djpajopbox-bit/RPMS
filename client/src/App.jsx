import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, Bell, ChevronRight, ClipboardList, HeartPulse, LayoutDashboard, Plus, Search, ShieldCheck, Smartphone, Thermometer, Users, X, Pencil, Trash2, Eye, RefreshCw } from 'lucide-react';
import { api } from './api.js';

const blank = { patient_id: '', device_id: '', heart_rate: '', spo2: '', temperature: '', recorded_at: new Date().toISOString().slice(0, 16) };
const prettyDate = value => value ? new Date(value).toLocaleString() : '—';

function App() {
  const [rows, setRows] = useState([]);
  const [patients, setPatients] = useState([]);
  const [devices, setDevices] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blank);
  const [fieldErrors, setFieldErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true); setError('');
    try {
      const [readings, patientOptions, deviceOptions] = await Promise.all([api.list(query), api.patients(), api.devices()]);
      setRows(readings); setPatients(patientOptions); setDevices(deviceOptions);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = setTimeout(load, 250); return () => clearTimeout(timer); }, [query]);

  const stats = useMemo(() => ({ total: rows.length, pulse: rows.length ? Math.round(rows.reduce((s, r) => s + Number(r.heart_rate), 0) / rows.length) : 0, oxygen: rows.length ? (rows.reduce((s, r) => s + Number(r.spo2), 0) / rows.length).toFixed(1) : '0.0', temperature: rows.length ? (rows.reduce((s, r) => s + Number(r.temperature), 0) / rows.length).toFixed(1) : '0.0' }), [rows]);

  function openCreate() { setForm(blank); setFieldErrors([]); setModal({ mode: 'create' }); }
  async function openEdit(row) {
    try { const full = await api.detail(row.id); setForm({ patient_id: full.patient_id, device_id: full.device_id || '', heart_rate: full.heart_rate, spo2: full.spo2, temperature: full.temperature, recorded_at: new Date(full.recorded_at).toISOString().slice(0, 16) }); setFieldErrors([]); setModal({ mode: 'edit', id: row.id }); }
    catch (e) { setError(e.message); }
  }
  async function openDetail(row) {
    try { const full = await api.detail(row.id); setModal({ mode: 'detail', data: full }); }
    catch (e) { setError(e.message); }
  }
  function validate() {
    const errors = [];
    if (!form.patient_id) errors.push('Select a patient.');
    if (!form.heart_rate || Number(form.heart_rate) < 1 || Number(form.heart_rate) > 300) errors.push('Heart rate must be 1–300 bpm.');
    if (form.spo2 === '' || Number(form.spo2) < 0 || Number(form.spo2) > 100) errors.push('SpO₂ must be 0–100%.');
    if (!form.temperature || Number(form.temperature) < 25 || Number(form.temperature) > 45) errors.push('Temperature must be 25–45 °C.');
    if (!form.recorded_at || Number.isNaN(Date.parse(form.recorded_at))) errors.push('Enter a valid date and time.');
    return errors;
  }
  async function submit(e) {
    e.preventDefault(); const errors = validate(); setFieldErrors(errors); if (errors.length) return;
    setSaving(true);
    const payload = { ...form, patient_id: Number(form.patient_id), device_id: form.device_id ? Number(form.device_id) : null, recorded_at: new Date(form.recorded_at).toISOString() };
    try { if (modal.mode === 'create') await api.create(payload); else await api.update(modal.id, payload); setModal(null); setNotice(modal.mode === 'create' ? 'Vital reading added successfully.' : 'Vital reading updated successfully.'); await load(); }
    catch (e) { setFieldErrors([e.message]); }
    finally { setSaving(false); }
  }
  async function remove(row) {
    if (!window.confirm(`Delete vital reading #${row.id}? This cannot be undone.`)) return;
    try { await api.remove(row.id); setNotice('Vital reading deleted.'); await load(); }
    catch (e) { setError(e.message); }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><HeartPulse size={23}/></div><div><strong>PulseCare</strong><span>REMOTE MONITORING</span></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav><a className="nav-item active"><LayoutDashboard size={18}/> Dashboard</a><a className="nav-item"><Users size={18}/> Patients</a><a className="nav-item"><Activity size={18}/> Vital readings</a><a className="nav-item"><Smartphone size={18}/> Devices</a><a className="nav-item"><Bell size={18}/> Alerts <span className="nav-count">0</span></a></nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={18}/><div><b>Secure workspace</b><span>Patient data protected</span></div></div><div className="profile"><div className="avatar">AD</div><div><b>Administrator</b><span>System manager</span></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="crumb">Workspace <ChevronRight size={14}/> <b>Dashboard</b></div><div className="top-actions"><span className="live-dot">System online</span><button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">AD</div></div></header>
      <section className="page-content">
        <div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Monitoring dashboard</h1><p>Track patient vital signs and manage incoming readings.</p></div><button className="primary-btn" onClick={openCreate}><Plus size={17}/> Add vital reading</button></div>
        {notice && <div className="notice success"><ShieldCheck size={17}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16}/></button></div>}
        {error && <div className="notice error"><AlertCircle size={17}/>{error}<button onClick={() => setError('')} aria-label="Dismiss"><X size={16}/></button></div>}
        <div className="stat-grid">
          <Stat icon={<ClipboardList/>} label="Total readings" value={stats.total} note="Records in current results" tone="blue"/>
          <Stat icon={<HeartPulse/>} label="Average heart rate" value={`${stats.pulse} bpm`} note="Across current results" tone="pink"/>
          <Stat icon={<Activity/>} label="Average SpO₂" value={`${stats.oxygen}%`} note="Oxygen saturation" tone="green"/>
          <Stat icon={<Thermometer/>} label="Average temperature" value={`${stats.temperature} °C`} note="Body temperature" tone="orange"/>
        </div>
        <section className="panel">
          <div className="panel-heading"><div><h2>Recent vital readings</h2><p>View, search, and manage patient measurements.</p></div><button className="refresh-btn" onClick={load}><RefreshCw size={15}/> Refresh</button></div>
          <div className="toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search patient name or reading ID…" aria-label="Search readings"/></div><span className="result-count">{rows.length} {rows.length === 1 ? 'record' : 'records'}</span></div>
          {loading ? <div className="state"><div className="spinner"/>Loading vital readings…</div> : rows.length === 0 ? <div className="state"><ClipboardList size={30}/><b>No vital readings found</b><span>Add a reading or try another search.</span></div> : <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Heart rate</th><th>SpO₂</th><th>Temperature</th><th>Device</th><th>Recorded</th><th>Actions</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><div className="patient-cell"><div className="patient-avatar">{(row.patient_name || 'P').split(' ').map(x => x[0]).slice(0,2).join('')}</div><div><b>{row.patient_name}</b><span>Reading #{row.id}</span></div></div></td><td><b>{row.heart_rate}</b> <small>bpm</small></td><td><span className={`metric-pill ${Number(row.spo2) < 95 ? 'warning' : 'normal'}`}>{row.spo2}%</span></td><td>{row.temperature} °C</td><td>{row.device_type || '—'}</td><td>{prettyDate(row.recorded_at)}</td><td><div className="row-actions"><button title="View" aria-label="View" onClick={() => openDetail(row)}><Eye size={16}/></button><button title="Edit" aria-label="Edit" onClick={() => openEdit(row)}><Pencil size={16}/></button><button className="danger-action" title="Delete" aria-label="Delete" onClick={() => remove(row)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>}
        </section>
        <footer>PulseCare RPM <span>•</span> Remote Patient Monitoring <span className="footer-right">Secure clinical data workspace</span></footer>
      </section>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><div><div className="eyebrow">{modal.mode === 'detail' ? 'RECORD DETAILS' : 'VITALS MANAGEMENT'}</div><h2 id="modal-title">{modal.mode === 'create' ? 'Add vital reading' : modal.mode === 'edit' ? 'Edit vital reading' : `Vital reading #${modal.data.id}`}</h2></div><button className="icon-btn" onClick={() => setModal(null)} aria-label="Close"><X size={19}/></button></div>
      {modal.mode === 'detail' ? <div className="detail-grid">{[['Patient',modal.data.patient_name],['Device',modal.data.device_type || 'Not assigned'],['Heart rate',`${modal.data.heart_rate} bpm`],['SpO₂',`${modal.data.spo2}%`],['Temperature',`${modal.data.temperature} °C`],['Recorded at',prettyDate(modal.data.recorded_at)]].map(([k,v]) => <div className="detail-item" key={k}><span>{k}</span><b>{v}</b></div>)}</div> : <form onSubmit={submit} noValidate><div className="form-grid"><label>Patient <select required value={form.patient_id} onChange={e => setForm({...form, patient_id:e.target.value})}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></label><label>Device <select value={form.device_id} onChange={e => setForm({...form, device_id:e.target.value})}><option value="">No device / optional</option>{devices.map(d => <option key={d.id} value={d.id}>{d.device_type} {d.serial_number ? `· ${d.serial_number}` : ''}</option>)}</select></label><label>Heart rate (bpm) <input type="number" min="1" max="300" required value={form.heart_rate} onChange={e => setForm({...form, heart_rate:e.target.value})} placeholder="e.g. 78"/></label><label>SpO₂ (%) <input type="number" min="0" max="100" required value={form.spo2} onChange={e => setForm({...form, spo2:e.target.value})} placeholder="e.g. 98"/></label><label>Temperature (°C) <input type="number" min="25" max="45" step="0.1" required value={form.temperature} onChange={e => setForm({...form, temperature:e.target.value})} placeholder="e.g. 36.7"/></label><label>Recorded at <input type="datetime-local" required value={form.recorded_at} onChange={e => setForm({...form, recorded_at:e.target.value})}/></label></div>{fieldErrors.length > 0 && <div className="form-errors" role="alert">{fieldErrors.map(err => <div key={err}>{err}</div>)}</div>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={() => setModal(null)}>Cancel</button><button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Saving…' : modal.mode === 'create' ? 'Save reading' : 'Save changes'}</button></div></form>}
      {modal.mode === 'detail' && <div className="modal-actions"><button className="secondary-btn" onClick={() => setModal(null)}>Close</button></div>}</section></div>}
  </div>;
}
function Stat({icon,label,value,note,tone}) { return <article className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></article>; }
export default App;
