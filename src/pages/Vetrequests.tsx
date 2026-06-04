import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { RootState } from '../app/store';
import api from '../services/api';
import {
  Syringe, Clock, CheckCircle2, Route, Flag, XCircle,
  AlertTriangle, MapPin, Phone, Calendar, CreditCard,
  Loader2, Map, Navigation, FileText, User, Activity
} from 'lucide-react';

interface VetRequest {
  id: number; animal: number;
  animal_details?: { id: number; tag_id: string; species: string; breed: string; colour: string; health_status: string; image: string | null; };
  pastoralist_name?: string; pastoralist_phone?: string;
  vet_name?: string; vet_phone?: string;
  status: 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  urgency: 'LOW' | 'MEDIUM' | 'HIGH';
  symptoms: string; additional_notes?: string;
  pastoralist_location_name?: string; preferred_date?: string;
  consultation_fee?: number; payment_status?: 'PENDING' | 'PAID' | 'FAILED';
  mpesa_receipt?: string; created_at: string; accepted_at?: string; completed_at?: string;
}
interface Animal { id: number; tag_id: string; species: string; health_status: string; }
interface PastoralistLocation { lat: number; lng: number; name: string; phone: string; location_name?: string; }

const STATUS_META: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  PENDING:     { label: 'Pending',     color: '#854D0E', bg: '#FEF9C3', border: '#FDE047', icon: <Clock size={14} /> },
  ACCEPTED:    { label: 'Accepted',    color: '#166534', bg: '#DCFCE7', border: '#86EFAC', icon: <CheckCircle2 size={14} /> },
  IN_PROGRESS: { label: 'In Progress', color: '#7C3AED', bg: '#EDE9FE', border: '#C4B5FD', icon: <Route size={14} /> },
  COMPLETED:   { label: 'Completed',   color: '#5A7A3E', bg: '#F0F7E8', border: '#C8D8B0', icon: <Flag size={14} /> },
  CANCELLED:   { label: 'Cancelled',   color: '#6B7280', bg: '#F3F4F6', border: '#D1D5DB', icon: <XCircle size={14} /> },
};
const URGENCY_META: Record<string, { color: string; bg: string }> = {
  LOW:    { color: '#166534', bg: '#DCFCE7' },
  MEDIUM: { color: '#854D0E', bg: '#FEF9C3' },
  HIGH:   { color: '#991B1B', bg: '#FEE2E2' },
};

const injectStyles = () => {
  if (document.getElementById('ap-vet-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-vet-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-vet-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;padding:20px 22px;animation:fadeUp .3s ease both;transition:box-shadow .18s;}
    .ap-vet-card:hover{box-shadow:0 4px 18px rgba(45,80,22,.1);}
    .ap-vt-input{width:100%;padding:11px 13px;border:2px solid #D4C9B0;border-radius:8px;font-size:14px;color:#1A1A0F;background:#FFFEF9;outline:none;transition:border-color .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-vt-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.1);}
    .ap-action-btn:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
    .live-dot{width:9px;height:9px;border-radius:50%;background:#16A34A;animation:pulse 1.5s infinite;display:inline-block;}
  `;
  document.head.appendChild(s);
};

const S: Record<string, React.CSSProperties> = {
  page:   { fontFamily: "'Georgia','Times New Roman',serif" },
  lbl:    { display: 'block', fontSize: 12, fontWeight: 600, color: '#2D4A1E', marginBottom: 6, textTransform: 'uppercase' as const, letterSpacing: '0.4px' },
  stitle: { fontSize: 10, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '1.5px', color: '#5A7A3E', marginBottom: 14, paddingBottom: 8, borderBottom: '1.5px solid #D4C9B0' },
  spin:   { animation: 'spin .8s linear infinite', display: 'inline-block' } as React.CSSProperties,
  errbox: { background: '#FEF2F2', border: '1px solid #FECACA', borderLeft: '4px solid #DC2626', borderRadius: 8, padding: '12px 16px', marginBottom: 20, color: '#991B1B', fontSize: 14 },
};

const VetRequests: React.FC = () => {
  const userType = useSelector((s: RootState) => s.auth.user_type);
  const isVet    = userType === 'VET';
  const isPastor = userType === 'PASTORALIST';

  const [requests, setRequests]       = useState<VetRequest[]>([]);
  const [animals, setAnimals]         = useState<Animal[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showForm, setShowForm]       = useState(false);
  const [saving, setSaving]           = useState(false);
  const [formErr, setFormErr]         = useState('');
  const [actionErr, setActionErr]     = useState<Record<number, string>>({});
  const [accepting, setAccepting]     = useState<number | null>(null);
  const [paying, setPaying]           = useState<number | null>(null);
  const [payResult, setPayResult]     = useState<Record<number, string>>({});
  const [feeInput, setFeeInput]       = useState<Record<number, string>>({});
  const [filter, setFilter]           = useState<'ALL' | 'PENDING' | 'ACCEPTED' | 'COMPLETED'>('ALL');
  const [gps, setGps]                 = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [loc, setLoc]                 = useState<{ lat: number; lng: number } | null>(null);
  const [pastoralistLocs, setPastoralistLocs] = useState<Record<number, PastoralistLocation>>({});
  const [vetLocs, setVetLocs]         = useState<Record<number, { lat: number; lng: number; vet_name: string; vet_phone: string }>>({});
  const locationRef                   = useRef<NodeJS.Timeout | null>(null);

  const [form, setForm] = useState({ animal: '', urgency: 'MEDIUM', symptoms: '', additional_notes: '', preferred_date: '', location_name: '' });

  useEffect(() => { injectStyles(); loadAll(); getGPS(); }, []);

  useEffect(() => {
    if (!isVet) return;
    const active = requests.filter(r => r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS');
    if (!active.length) return;
    const share = () => {
      navigator.geolocation?.getCurrentPosition(pos => {
        active.forEach(r => api.post(`/vet-requests/${r.id}/update-location/`, { lat: pos.coords.latitude, lng: pos.coords.longitude }).catch(() => {}));
      }, undefined, { enableHighAccuracy: true, timeout: 10000 });
    };
    const fetchPastoralistLocs = async () => {
      for (const r of active) {
        try { const res = await api.get(`/vet-requests/${r.id}/pastoralist-location/`); setPastoralistLocs(p => ({ ...p, [r.id]: res.data })); } catch {}
      }
    };
    share(); fetchPastoralistLocs();
    locationRef.current = setInterval(() => { share(); fetchPastoralistLocs(); }, 15000);
    return () => { if (locationRef.current) clearInterval(locationRef.current); };
  }, [requests, isVet]);

  useEffect(() => {
    if (!isPastor) return;
    const active = requests.filter(r => r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS');
    if (!active.length) return;
    const poll = async () => {
      for (const r of active) {
        try { const res = await api.get(`/vet-requests/${r.id}/vet-location/`); setVetLocs(p => ({ ...p, [r.id]: res.data })); } catch {}
      }
    };
    poll();
    const interval = setInterval(poll, 15000);
    return () => clearInterval(interval);
  }, [requests, isPastor]);

  const getGPS = () => {
    if (!navigator.geolocation) { setGps('error'); return; }
    setGps('loading');
    navigator.geolocation.getCurrentPosition(
      p => { setLoc({ lat: p.coords.latitude, lng: p.coords.longitude }); setGps('ok'); },
      () => setGps('error'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [vRes, aRes] = await Promise.all([
        api.get('/vet-requests/'),
        isPastor ? api.get('/livestock/') : Promise.resolve({ data: [] }),
      ]);
      setRequests(vRes.data); setAnimals(aRes.data);
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormErr('');
    if (!form.animal)   { setFormErr('Please select an animal'); return; }
    if (!form.symptoms) { setFormErr('Please describe the symptoms'); return; }
    setSaving(true);
    try {
      await api.post('/vet-requests/', {
        animal: parseInt(form.animal), urgency: form.urgency, symptoms: form.symptoms,
        additional_notes: form.additional_notes, preferred_date: form.preferred_date || undefined,
        pastoralist_location: loc ? `POINT(${loc.lng} ${loc.lat})` : 'POINT(36.7820 -1.8500)',
        pastoralist_location_name: form.location_name || (loc ? `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` : 'Kajiado County'),
      });
      setShowForm(false);
      setForm({ animal: '', urgency: 'MEDIUM', symptoms: '', additional_notes: '', preferred_date: '', location_name: '' });
      loadAll();
    } catch (err: any) {
      const d = err.response?.data;
      setFormErr(d?.detail || d?.error || (typeof d === 'object' ? Object.values(d).flat().join(' ') : null) || 'Could not submit request');
    } finally { setSaving(false); }
  };

  const handleAccept = async (id: number) => {
    setAccepting(id); setActionErr(p => ({ ...p, [id]: '' }));
    try { await api.post(`/vet-requests/${id}/accept/`, { consultation_fee: feeInput[id] || null }); loadAll(); }
    catch (err: any) { setActionErr(p => ({ ...p, [id]: err.response?.data?.error || 'Could not accept' })); }
    finally { setAccepting(null); }
  };

  const handleMarkComplete = async (id: number) => {
    try { await api.post(`/vet-requests/${id}/mark-complete/`); loadAll(); }
    catch (err: any) { setActionErr(p => ({ ...p, [id]: err.response?.data?.error || 'Could not complete' })); }
  };

  const handlePayment = async (id: number) => {
    setPaying(id);
    try { await api.post(`/vet-requests/${id}/initiate-payment/`); setPayResult(p => ({ ...p, [id]: 'STK push sent. Enter your M-Pesa PIN.' })); }
    catch { setPayResult(p => ({ ...p, [id]: 'Payment initiation failed. Try again.' })); }
    finally { setPaying(null); }
  };

  const filtered  = filter === 'ALL' ? requests : requests.filter(r => r.status === filter);
  const pending   = requests.filter(r => r.status === 'PENDING').length;
  const accepted  = requests.filter(r => r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS').length;
  const completed = requests.filter(r => r.status === 'COMPLETED').length;

  const btnBase: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '11px 22px', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 700, fontFamily: "'Georgia',serif", transition: 'opacity .2s,transform .15s' };

  return (
    <div style={S.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 700, color: '#1B3A0F' }}>
            {isVet ? 'Veterinary Requests' : 'My Vet Requests'}
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 700, background: '#E8F5D0', color: '#2D5016', padding: '2px 12px', borderRadius: 20, border: '1px solid #C8D8B0', verticalAlign: 'middle' }}>{requests.length} total</span>
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#7A8C6E', fontStyle: 'italic' }}>
            {isVet ? 'Accept requests — see where the pastoralist is on Google Maps' : 'Request a vet visit — track the vet\'s live location'}
          </p>
        </div>
        {isPastor && (
          <button onClick={() => setShowForm(!showForm)}
            style={{ ...btnBase, background: showForm ? '#F5F0E8' : 'linear-gradient(135deg,#1A5276,#2471A3)', color: showForm ? '#5A7A3E' : '#fff', border: showForm ? '2px solid #D4C9B0' : 'none' }}>
            <Syringe size={16} /> {showForm ? 'Cancel' : 'Request Vet Visit'}
          </button>
        )}
      </div>

      {requests.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {[{ icon: <Clock size={18} />, label: 'Pending', val: pending, color: '#854D0E' }, { icon: <CheckCircle2 size={18} />, label: 'Active', val: accepted, color: '#166534' }, { icon: <Flag size={18} />, label: 'Completed', val: completed, color: '#5A7A3E' }]
            .map(p => (
              <div key={p.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 18px', borderRadius: 10, border: '1.5px solid #E8E0D0', background: '#FFFEF9' }}>
                <span style={{ color: p.color }}>{p.icon}</span>
                <div><div style={{ fontSize: 18, fontWeight: 700, color: p.color, lineHeight: 1 }}>{p.val}</div><div style={{ fontSize: 11, color: '#7A8C6E' }}>{p.label}</div></div>
              </div>
            ))}
        </div>
      )}

      {showForm && isPastor && (
        <div style={{ background: '#F5F0E8', borderRadius: 14, padding: '24px 28px', marginBottom: 24, border: '1.5px solid #D4C9B0' }}>
          <div style={S.stitle}>Request Vet Visit</div>
          {formErr && <div style={S.errbox}><strong>Error</strong><br />{formErr}</div>}
          <form onSubmit={handleSubmit} noValidate>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={S.lbl}>Animal *</label>
                <select className="ap-vt-input" value={form.animal} onChange={e => setForm(p => ({ ...p, animal: e.target.value }))} required>
                  <option value="">Select animal</option>
                  {animals.map(a => <option key={a.id} value={a.id}>{a.tag_id} ({a.species}) — {a.health_status}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>Urgency *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['LOW', 'MEDIUM', 'HIGH'].map(u => {
                    const um = URGENCY_META[u];
                    return (
                      <button key={u} type="button" onClick={() => setForm(p => ({ ...p, urgency: u }))}
                        style={{ flex: 1, padding: '10px 8px', border: `2px solid ${form.urgency === u ? um.color : '#D4C9B0'}`, borderRadius: 9, background: form.urgency === u ? um.bg : '#FFFEF9', color: form.urgency === u ? um.color : '#5A7A3E', fontWeight: form.urgency === u ? 700 : 400, fontSize: 12, cursor: 'pointer', fontFamily: "'Georgia',serif" }}>
                        {u}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={S.lbl}>Symptoms *</label>
              <textarea className="ap-vt-input" value={form.symptoms} onChange={e => setForm(p => ({ ...p, symptoms: e.target.value }))} rows={3} placeholder="e.g. limping, loss of appetite, swollen leg…" style={{ resize: 'vertical' }} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={S.lbl}>Additional Notes</label>
                <textarea className="ap-vt-input" value={form.additional_notes} onChange={e => setForm(p => ({ ...p, additional_notes: e.target.value }))} rows={2} style={{ resize: 'vertical' }} />
              </div>
              <div>
                <label style={S.lbl}>Preferred Date</label>
                <input className="ap-vt-input" type="date" value={form.preferred_date} onChange={e => setForm(p => ({ ...p, preferred_date: e.target.value }))} min={new Date().toISOString().slice(0, 10)} />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={S.lbl}>Your Location</label>
              {gps === 'ok' && loc ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#DCFCE7', borderRadius: 9, border: '1.5px solid #86EFAC', marginBottom: 8 }}>
                  <MapPin size={18} color="#166534" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: '#166534', fontSize: 13 }}>GPS captured</div>
                    <div style={{ fontSize: 12, color: '#16A34A' }}>{loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}</div>
                  </div>
                  <button type="button" onClick={getGPS} style={{ fontSize: 12, color: '#166534', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Refresh</button>
                </div>
              ) : (
                <div style={{ padding: '10px 14px', background: '#FEF9C3', borderRadius: 8, border: '1.5px solid #FDE047', marginBottom: 8, fontSize: 12, color: '#854D0E', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} /> GPS unavailable — describe your location below
                </div>
              )}
              <input className="ap-vt-input" value={form.location_name} onChange={e => setForm(p => ({ ...p, location_name: e.target.value }))} placeholder="e.g. Near Kajiado town, off Namanga road" />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button type="submit" disabled={saving}
                style={{ ...btnBase, flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg,#1A5276,#2471A3)', color: '#fff', opacity: saving ? 0.7 : 1, cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? <><Loader2 size={16} style={S.spin} /> Sending…</> : <><Syringe size={16} /> Send Vet Request</>}
              </button>
              <button type="button" onClick={() => setShowForm(false)} style={{ ...btnBase, background: '#F5F0E8', color: '#5A7A3E', border: '2px solid #D4C9B0' }}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {(['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ padding: '7px 16px', border: '2px solid #D4C9B0', borderRadius: 8, background: filter === f ? '#2D5016' : '#FFFEF9', color: filter === f ? '#E8F5D0' : '#5A7A3E', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif", transition: 'all .15s' }}>
            {f === 'ALL' ? `All (${requests.length})` : f === 'PENDING' ? `Pending (${pending})` : f === 'ACCEPTED' ? `Active (${accepted})` : `Completed (${completed})`}
          </button>
        ))}
      </div>

      {loading && [1, 2, 3].map(i => <div key={i} style={{ height: 100, background: '#E8E0D0', borderRadius: 12, marginBottom: 12, opacity: 1 - i * .2 }} />)}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: '#FFFEF9', borderRadius: 16, border: '2px dashed #D4C9B0' }}>
          <Syringe size={56} color="#D4C9B0" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1B3A0F', marginBottom: 6 }}>
            {filter === 'ALL' ? (isVet ? 'No requests yet' : 'No vet requests yet') : `No ${filter.toLowerCase()} requests`}
          </div>
          {isPastor && filter === 'ALL' && (
            <button onClick={() => setShowForm(true)} style={{ ...btnBase, marginTop: 16, background: 'linear-gradient(135deg,#1A5276,#2471A3)', color: '#fff', cursor: 'pointer' }}>
              <Syringe size={16} /> Request First Vet Visit
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map((req, i) => {
          const sm   = STATUS_META[req.status] ?? STATUS_META.PENDING;
          const um   = URGENCY_META[req.urgency] ?? URGENCY_META.MEDIUM;
          const ad   = req.animal_details;
          const vLoc = vetLocs[req.id];
          const pLoc = pastoralistLocs[req.id];

          return (
            <div key={req.id} className="ap-vet-card" style={{ animationDelay: `${i * .04}s`, borderLeft: `4px solid ${sm.border}` }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: '#F0F7E8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1.5px solid #D4C9B0', overflow: 'hidden' }}>
                    {ad?.image ? <img src={ad.image} alt={ad.tag_id} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Activity size={24} color="#2D5016" />}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 3 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: '#1B3A0F' }}>{ad?.tag_id || `Animal #${req.animal}`}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 12, background: sm.bg, color: sm.color, border: `1px solid ${sm.border}`, display: 'inline-flex', alignItems: 'center', gap: 4 }}>{sm.icon} {sm.label}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: um.bg, color: um.color }}>{req.urgency}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#5A7A3E' }}>{ad?.species}{ad?.breed ? ` · ${ad.breed}` : ''}{ad?.colour ? ` · ${ad.colour}` : ''}</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: '#9AA88A', textAlign: 'right' }}>#{req.id} · {new Date(req.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
              </div>

              <div style={{ background: '#F5F0E8', borderRadius: 9, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#2D4A1E', lineHeight: 1.6 }}>
                <strong>Symptoms:</strong> {req.symptoms}
                {req.additional_notes && <><br /><strong>Notes:</strong> {req.additional_notes}</>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: '8px 20px', marginBottom: 14 }}>
                {[
                  ...(isVet ? [{ icon: <User size={11} />, label: 'Pastoralist', val: req.pastoralist_name || '—' }, { icon: <Phone size={11} />, label: 'Phone', val: req.pastoralist_phone || '—' }] : [
                    ...(req.vet_name ? [{ icon: <Syringe size={11} />, label: 'Vet', val: req.vet_name }, { icon: <Phone size={11} />, label: 'Vet Phone', val: req.vet_phone || '—' }] : [])
                  ]),
                  { icon: <Calendar size={11} />, label: 'Preferred', val: req.preferred_date || 'Flexible' },
                  { icon: <MapPin size={11} />, label: 'Location', val: req.pastoralist_location_name || '—' },
                  ...(req.consultation_fee ? [{ icon: <CreditCard size={11} />, label: 'Fee', val: `KES ${Number(req.consultation_fee).toLocaleString()}` }] : []),
                ].map(({ icon, label, val }) => (
                  <div key={label}>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: '#9AA88A', marginBottom: 2, display: 'flex', alignItems: 'center', gap: 3 }}>{icon} {label}</div>
                    <div style={{ fontSize: 13, color: '#1B3A0F', fontWeight: 600 }}>{val}</div>
                  </div>
                ))}
              </div>

              {ad && (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS' || req.status === 'COMPLETED') && (
                <Link to={`/livestock/${ad.id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14, color: '#1A5276', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
                  <FileText size={13} /> View {ad.tag_id} health records
                </Link>
              )}

              {isVet && (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS') && (
                <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 10, padding: '14px 16px', marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#166534', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={13} /> Pastoralist Location — Navigate Here</div>
                  {pLoc ? (
                    <>
                      <div style={{ fontSize: 13, color: '#166534', marginBottom: 10 }}>
                        <User size={12} style={{ display: 'inline', marginRight: 4 }} />{pLoc.name}
                        {pLoc.phone && <> · <a href={`tel:${pLoc.phone}`} style={{ color: '#2D5016', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}><Phone size={12} /> Call</a></>}
                        <br /><span style={{ fontSize: 12 }}>{pLoc.lat.toFixed(5)}, {pLoc.lng.toFixed(5)}</span>
                        {pLoc.location_name && <><br /><span style={{ color: '#5A7A3E', fontSize: 12 }}>{pLoc.location_name}</span></>}
                      </div>
                      <a href={`https://www.google.com/maps?q=${pLoc.lat},${pLoc.lng}`} target="_blank" rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#2D5016', color: '#E8F5D0', borderRadius: 9, textDecoration: 'none', fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
                        <Map size={14} /> Navigate on Google Maps
                      </a>
                    </>
                  ) : <div style={{ fontSize: 13, color: '#5A7A3E', fontStyle: 'italic' }}>{req.pastoralist_location_name ? req.pastoralist_location_name : 'Pastoralist GPS not available'}</div>}
                </div>
              )}

              {isVet && (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#166534', background: '#DCFCE7', borderRadius: 9, padding: '10px 14px', marginBottom: 14 }}>
                  <span className="live-dot" /> Your location is being shared with the pastoralist every 15 seconds
                </div>
              )}

              {isPastor && vLoc && (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS') && (
                <div style={{ background: '#EDE9FE', border: '1px solid #C4B5FD', borderRadius: 10, padding: '14px 16px', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span className="live-dot" /><span style={{ fontSize: 13, fontWeight: 700, color: '#5B21B6' }}>Vet Location — Live</span></div>
                  <div style={{ fontSize: 13, color: '#4C1D95', marginBottom: 10 }}>
                    <Syringe size={12} style={{ display: 'inline', marginRight: 4 }} />Dr. {vLoc.vet_name}
                    {vLoc.vet_phone && <> · <a href={`tel:${vLoc.vet_phone}`} style={{ color: '#5B21B6', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}><Phone size={12} /> Call</a></>}
                    <br /><span style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}><MapPin size={12} />{vLoc.lat.toFixed(5)}, {vLoc.lng.toFixed(5)}</span>
                  </div>
                  <a href={`https://www.google.com/maps?q=${vLoc.lat},${vLoc.lng}`} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#5B21B6', color: '#fff', borderRadius: 9, textDecoration: 'none', fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
                    <Map size={14} /> Open in Google Maps
                  </a>
                </div>
              )}

              {actionErr[req.id] && <div style={{ fontSize: 13, color: '#991B1B', background: '#FEE2E2', borderRadius: 8, padding: '8px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={14} />{actionErr[req.id]}</div>}

              {isVet && req.status === 'PENDING' && (
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ ...S.lbl, fontSize: 11 }}>Consultation Fee (KES)</label>
                    <input className="ap-vt-input" type="number" placeholder="e.g. 2000" value={feeInput[req.id] || ''} onChange={e => setFeeInput(p => ({ ...p, [req.id]: e.target.value }))} style={{ maxWidth: 160 }} />
                  </div>
                  <button className="ap-action-btn" onClick={() => handleAccept(req.id)} disabled={accepting === req.id}
                    style={{ ...btnBase, marginTop: 22, background: 'linear-gradient(135deg,#1A5276,#2471A3)', color: '#fff', opacity: accepting === req.id ? 0.7 : 1, cursor: accepting === req.id ? 'not-allowed' : 'pointer' }}>
                    {accepting === req.id ? <><Loader2 size={16} style={S.spin} /> Accepting…</> : <><CheckCircle2 size={16} /> Accept Request</>}
                  </button>
                </div>
              )}

              {isPastor && (req.status === 'ACCEPTED' || req.status === 'IN_PROGRESS') && (
                <button className="ap-action-btn" onClick={() => handleMarkComplete(req.id)}
                  style={{ ...btnBase, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', cursor: 'pointer' }}>
                  <Flag size={16} /> Mark Visit Complete
                </button>
              )}

              {payResult[req.id] && <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#166534', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={14} />{payResult[req.id]}</div>}

              {isPastor && req.status === 'COMPLETED' && req.payment_status === 'PENDING' && req.consultation_fee && (
                <button className="ap-action-btn" onClick={() => handlePayment(req.id)} disabled={paying === req.id}
                  style={{ ...btnBase, marginTop: 10, background: 'linear-gradient(135deg,#1E40AF,#1D4ED8)', color: '#fff', opacity: paying === req.id ? 0.7 : 1, cursor: paying === req.id ? 'not-allowed' : 'pointer' }}>
                  {paying === req.id ? <><Loader2 size={16} style={S.spin} /> Processing…</> : <><CreditCard size={16} /> Pay Dr. {req.vet_name || 'Vet'} — KES {Number(req.consultation_fee).toLocaleString()} via M-Pesa</>}
                </button>
              )}

              {req.status === 'COMPLETED' && req.payment_status === 'PAID' && (
                <div style={{ fontSize: 13, color: '#166534', fontWeight: 700, marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={14} /> Paid · Receipt: {req.mpesa_receipt || '—'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VetRequests;