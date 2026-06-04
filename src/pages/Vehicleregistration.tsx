import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store';
import api from '../services/api';

interface Vehicle {
  id: number;
  registration_number: string;
  vehicle_type: string;
  capacity: number;
  has_ventilation: boolean;
  has_partitions: boolean;
  insurance_valid_until: string;
  inspection_valid_until: string;
  is_available: boolean;
}

const VEHICLE_TYPES = [
  { value:'PICKUP', label:'🛻 Pickup Truck',  sub:'Up to 10 animals' },
  { value:'MEDIUM', label:'🚐 Medium Truck',  sub:'10 – 30 animals'  },
  { value:'LARGE',  label:'🚛 Large Carrier', sub:'30+ animals'       },
];

const injectStyles = () => {
  if (document.getElementById('ap-veh-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-veh-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-veh-input{width:100%;padding:11px 14px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:14px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-veh-input:focus{border-color:#8B4513;box-shadow:0 0 0 3px rgba(139,69,19,.1);}
    .ap-veh-input.err{border-color:#DC2626!important;}
    .ap-vtype-btn{padding:14px 12px;border:2px solid #D4C9B0;border-radius:10px;
      background:#FFFEF9;cursor:pointer;font-family:'Georgia',serif;
      transition:all .15s;text-align:center;flex:1;}
    .ap-vtype-btn:hover{border-color:#8B4513;background:#FDF2E9;}
    .ap-vtype-btn.sel{border-color:#8B4513;background:#FDEBD0;color:#7D4600;}
    .ap-check-label{display:flex;align-items:center;gap:10px;cursor:pointer;
      font-size:14px;color:#2D4A1E;font-family:'Georgia',serif;padding:8px 0;}
    .ap-check-label input{width:18px;height:18px;cursor:pointer;accent-color:#8B4513;}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:   {fontFamily:"'Georgia','Times New Roman',serif"},
  card:   {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'28px 32px',maxWidth:640},
  lbl:    {display:'block',fontSize:12,fontWeight:600,color:'#7D4600',marginBottom:6,
           textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  stitle: {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',
           color:'#8B4513',marginBottom:14,paddingBottom:8,borderBottom:'1.5px solid #F5CBA7'},
  fg:     {marginBottom:16},
  two:    {display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:16},
  ferr:   {fontSize:12,color:'#DC2626',marginTop:4,display:'block'},
  spin:   {width:16,height:16,border:'2px solid rgba(255,255,255,.3)',
           borderTop:'2px solid #fff',borderRadius:'50%',
           animation:'spin .8s linear infinite',display:'inline-block'},
  errbox: {background:'#FEF2F2',border:'1px solid #FECACA',borderLeft:'4px solid #DC2626',
           borderRadius:8,padding:'12px 16px',marginBottom:20,color:'#991B1B',fontSize:14},
};

const VehicleRegistration: React.FC = () => {
  const userType = useSelector((s: RootState) => s.auth.user_type);
  const [vehicle,   setVehicle]   = useState<Vehicle|null>(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [showForm,  setShowForm]  = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [err,       setErr]       = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string,string>>({});

  const emptyForm = {
    registration_number:'', vehicle_type:'PICKUP', capacity:'',
    has_ventilation:true, has_partitions:true,
    insurance_valid_until:'', inspection_valid_until:'',
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { injectStyles(); loadVehicle(); }, []);

  const loadVehicle = async () => {
    setLoading(true);
    try {
      const r = await api.get('/vehicles/');
      if (r.data.length > 0) {
        setVehicle(r.data[0]);
        const v = r.data[0];
        setForm({
          registration_number:     v.registration_number,
          vehicle_type:            v.vehicle_type,
          capacity:                String(v.capacity),
          has_ventilation:         v.has_ventilation,
          has_partitions:          v.has_partitions,
          insurance_valid_until:   v.insurance_valid_until,
          inspection_valid_until:  v.inspection_valid_until,
        });
      }
    } catch { /* no vehicle yet */ }
    finally { setLoading(false); }
  };

  const validate = () => {
    const e: Record<string,string> = {};
    if (!form.registration_number.trim()) e.reg = 'Registration number required';
    if (!form.capacity || parseInt(form.capacity) < 1) e.cap = 'Capacity must be at least 1';
    if (!form.insurance_valid_until)   e.ins  = 'Insurance expiry required';
    if (!form.inspection_valid_until)  e.insp = 'Inspection expiry required';
    setFieldErrs(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        registration_number:    form.registration_number.toUpperCase().trim(),
        vehicle_type:           form.vehicle_type,
        capacity:               parseInt(form.capacity),
        has_ventilation:        form.has_ventilation,
        has_partitions:         form.has_partitions,
        insurance_valid_until:  form.insurance_valid_until,
        inspection_valid_until: form.inspection_valid_until,
      };
      if (vehicle) {
        const r = await api.patch(`/vehicles/${vehicle.id}/`, payload);
        setVehicle(r.data);
      } else {
        const r = await api.post('/vehicles/', payload);
        setVehicle(r.data);
      }
      setShowForm(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.detail || d?.error ||
        (typeof d === 'object' ? Object.values(d).flat().join(' ') : null) ||
        'Could not save vehicle';
      setErr(msg);
    } finally { setSaving(false); }
  };

  if (userType !== 'TRANSPORTER') {
    return (
      <div style={{ fontFamily:"'Georgia',serif", textAlign:'center',
        padding:'60px 20px', color:'#7A8C6E', fontStyle:'italic' }}>
        This page is only for transporters.
      </div>
    );
  }

  const vtMeta = VEHICLE_TYPES.find(v => v.value === (vehicle?.vehicle_type ?? form.vehicle_type));

  return (
    <div style={S.page}>
      <div style={{ marginBottom:24 }}>
        <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
          My Vehicle
        </h2>
        <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
          Register your vehicle so pastoralists know what to expect
        </p>
      </div>

      {loading && (
        <div style={{ height:140, background:'#E8E0D0', borderRadius:14, opacity:0.5 }} />
      )}

      {/* ── Vehicle card ── */}
      {!loading && vehicle && !showForm && (
        <div style={{ ...S.card, animation:'fadeUp .3s ease both', marginBottom:16 }}>
          <div style={{ display:'flex', alignItems:'flex-start',
            justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:20 }}>
            <div style={{ display:'flex', alignItems:'center', gap:14 }}>
              <div style={{ width:56, height:56, borderRadius:14,
                background:'#FDEBD0', border:'1.5px solid #F5CBA7',
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:30 }}>
                {vtMeta?.label.split(' ')[0] ?? '🚛'}
              </div>
              <div>
                <div style={{ fontSize:20, fontWeight:700, color:'#1B3A0F' }}>
                  {vehicle.registration_number}
                </div>
                <div style={{ fontSize:14, color:'#8B4513' }}>
                  {vtMeta?.label} · {vtMeta?.sub}
                </div>
              </div>
            </div>
            <span style={{ fontSize:12, fontWeight:700, padding:'3px 12px', borderRadius:20,
              background: vehicle.is_available ? '#DCFCE7' : '#FEE2E2',
              color:      vehicle.is_available ? '#166534' : '#991B1B',
              border:     `1px solid ${vehicle.is_available ? '#86EFAC' : '#FCA5A5'}` }}>
              {vehicle.is_available ? '✅ Available' : '🚫 Unavailable'}
            </span>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',
            gap:'12px 20px', marginBottom:20 }}>
            {[
              ['🐄','Capacity',   `${vehicle.capacity} animals`],
              ['💨','Ventilation', vehicle.has_ventilation ? 'Yes' : 'No'],
              ['🔲','Partitions',  vehicle.has_partitions ? 'Yes' : 'No'],
              ['🛡️','Insurance',  new Date(vehicle.insurance_valid_until).toLocaleDateString('en-KE',
                {day:'numeric',month:'short',year:'numeric'})],
              ['🔍','Inspection', new Date(vehicle.inspection_valid_until).toLocaleDateString('en-KE',
                {day:'numeric',month:'short',year:'numeric'})],
            ].map(([icon,label,val]) => (
              <div key={label as string}>
                <div style={{ fontSize:10, fontWeight:700, textTransform:'uppercase',
                  letterSpacing:'1px', color:'#9AA88A', marginBottom:2 }}>
                  {icon} {label}
                </div>
                <div style={{ fontSize:13, color:'#1B3A0F', fontWeight:600 }}>{val}</div>
              </div>
            ))}
          </div>

          <button onClick={() => { setShowForm(true); setSaved(false); }}
            style={{ padding:'10px 22px', background:'#F5F0E8', color:'#8B4513',
              border:'2px solid #F5CBA7', borderRadius:10, cursor:'pointer',
              fontSize:14, fontWeight:700, fontFamily:"'Georgia',serif" }}>
            ✏️ Edit Vehicle Details
          </button>
        </div>
      )}

      {/* Saved toast */}
      {saved && (
        <div style={{ background:'#DCFCE7', border:'1px solid #86EFAC', borderRadius:10,
          padding:'12px 18px', marginBottom:16, fontSize:14, color:'#166534', fontWeight:700 }}>
          ✅ Vehicle details saved successfully!
        </div>
      )}

      {/* ── No vehicle yet ── */}
      {!loading && !vehicle && !showForm && (
        <div style={{ textAlign:'center', padding:'60px 20px', background:'#FFFEF9',
          borderRadius:16, border:'2px dashed #F5CBA7', marginBottom:16 }}>
          <div style={{ fontSize:56, marginBottom:12 }}>🚛</div>
          <div style={{ fontSize:18, fontWeight:700, color:'#1B3A0F', marginBottom:8 }}>
            No vehicle registered yet
          </div>
          <div style={{ fontSize:13, color:'#7A8C6E', marginBottom:20, fontStyle:'italic' }}>
            Register your vehicle so pastoralists know your capacity and details
          </div>
          <button onClick={() => setShowForm(true)}
            style={{ display:'inline-flex', alignItems:'center', gap:8,
              padding:'12px 28px',
              background:'linear-gradient(135deg,#8B4513,#A0522D)',
              color:'#fff', border:'none', borderRadius:10, cursor:'pointer',
              fontSize:15, fontWeight:700, fontFamily:"'Georgia',serif" }}>
            🚛 Register My Vehicle
          </button>
        </div>
      )}

      {/* ── Registration form ── */}
      {showForm && (
        <div style={{ ...S.card, animation:'fadeUp .25s ease both' }}>
          <div style={S.stitle}>
            {vehicle ? 'Update Vehicle Details' : 'Register Vehicle'}
          </div>

          {err && <div style={S.errbox}><strong>Error:</strong> {err}</div>}

          <form onSubmit={handleSubmit} noValidate>

            {/* Vehicle type selector */}
            <div style={S.fg}>
              <label style={S.lbl}>Vehicle Type *</label>
              <div style={{ display:'flex', gap:10 }}>
                {VEHICLE_TYPES.map(vt => (
                  <button key={vt.value} type="button"
                    className={`ap-vtype-btn${form.vehicle_type===vt.value?' sel':''}`}
                    onClick={() => setForm(p => ({ ...p, vehicle_type: vt.value }))}>
                    <div style={{ fontSize:22, marginBottom:4 }}>{vt.label.split(' ')[0]}</div>
                    <div style={{ fontSize:12, fontWeight:700,
                      color: form.vehicle_type===vt.value ? '#7D4600' : '#1B3A0F' }}>
                      {vt.label.split(' ').slice(1).join(' ')}
                    </div>
                    <div style={{ fontSize:11, color:'#9AA88A', marginTop:2 }}>{vt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Reg number + capacity */}
            <div style={S.two}>
              <div>
                <label style={S.lbl}>Registration Number *</label>
                <input className={`ap-veh-input${fieldErrs.reg?' err':''}`}
                  value={form.registration_number}
                  onChange={e=>setForm(p=>({...p,registration_number:e.target.value.toUpperCase()}))}
                  placeholder="e.g. KBZ 123A"
                  disabled={saving} />
                {fieldErrs.reg && <span style={S.ferr}>{fieldErrs.reg}</span>}
              </div>
              <div>
                <label style={S.lbl}>Animal Capacity *</label>
                <input className={`ap-veh-input${fieldErrs.cap?' err':''}`}
                  type="number" min="1"
                  value={form.capacity}
                  onChange={e=>setForm(p=>({...p,capacity:e.target.value}))}
                  placeholder="e.g. 15"
                  disabled={saving} />
                {fieldErrs.cap && <span style={S.ferr}>{fieldErrs.cap}</span>}
              </div>
            </div>

            {/* Insurance + inspection */}
            <div style={S.two}>
              <div>
                <label style={S.lbl}>Insurance Valid Until *</label>
                <input className={`ap-veh-input${fieldErrs.ins?' err':''}`}
                  type="date"
                  value={form.insurance_valid_until}
                  onChange={e=>setForm(p=>({...p,insurance_valid_until:e.target.value}))}
                  min={new Date().toISOString().slice(0,10)}
                  disabled={saving} />
                {fieldErrs.ins && <span style={S.ferr}>{fieldErrs.ins}</span>}
              </div>
              <div>
                <label style={S.lbl}>Inspection Valid Until *</label>
                <input className={`ap-veh-input${fieldErrs.insp?' err':''}`}
                  type="date"
                  value={form.inspection_valid_until}
                  onChange={e=>setForm(p=>({...p,inspection_valid_until:e.target.value}))}
                  min={new Date().toISOString().slice(0,10)}
                  disabled={saving} />
                {fieldErrs.insp && <span style={S.ferr}>{fieldErrs.insp}</span>}
              </div>
            </div>

            {/* Features */}
            <div style={{ marginBottom:20 }}>
              <label style={S.lbl}>Vehicle Features</label>
              <div style={{ background:'#FDF2E9', borderRadius:9, padding:'8px 16px',
                border:'1.5px solid #F5CBA7' }}>
                <label className="ap-check-label">
                  <input type="checkbox" checked={form.has_ventilation}
                    onChange={e=>setForm(p=>({...p,has_ventilation:e.target.checked}))}
                    disabled={saving} />
                  💨 Has ventilation / air openings
                </label>
                <label className="ap-check-label">
                  <input type="checkbox" checked={form.has_partitions}
                    onChange={e=>setForm(p=>({...p,has_partitions:e.target.checked}))}
                    disabled={saving} />
                  🔲 Has internal partitions / dividers
                </label>
              </div>
            </div>

            <div style={{ display:'flex', gap:12 }}>
              <button type="submit" disabled={saving}
                style={{ flex:1, padding:'12px',
                  background:'linear-gradient(135deg,#8B4513,#A0522D)',
                  color:'#fff', border:'none', borderRadius:10,
                  cursor:saving?'not-allowed':'pointer',
                  fontSize:15, fontWeight:700, fontFamily:"'Georgia',serif",
                  opacity:saving?0.7:1,
                  display:'flex', alignItems:'center', justifyContent:'center', gap:10,
                  transition:'opacity .2s' }}>
                {saving
                  ? <><span style={S.spin}/>Saving…</>
                  : vehicle ? '✓ Update Vehicle' : '🚛 Register Vehicle'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} disabled={saving}
                style={{ padding:'12px 22px', background:'#F5F0E8', color:'#8B4513',
                  border:'2px solid #F5CBA7', borderRadius:10, cursor:'pointer',
                  fontSize:14, fontWeight:600, fontFamily:"'Georgia',serif" }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default VehicleRegistration;