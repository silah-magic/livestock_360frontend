import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import api from '../services/api';

interface HealthRecord {
  id: number;
  animal: number;
  animal_tag?: string;
  record_type: string;
  service_date: string;
  next_due_date?: string;
  diagnosis?: string;
  treatment_given?: string;
  medication_used?: string;
  dosage?: string;
  notes?: string;
  veterinarian_name?: string;
}

interface Certificate {
  id: number;
  animal: number;
  certificate_number: string;
  valid_until: string;
  is_valid: boolean;
  issued_date: string;
  issued_by_name?: string;
}

const TYPE_META: Record<string, { icon: string; color: string; bg: string }> = {
  VACCINATION:   { icon: '💉', color: '#166534', bg: '#DCFCE7' },
  TREATMENT:     { icon: '🩺', color: '#991B1B', bg: '#FEE2E2' },
  CHECKUP:       { icon: '🔍', color: '#1E40AF', bg: '#DBEAFE' },
  CERTIFICATION: { icon: '📜', color: '#6B21A8', bg: '#F3E8FF' },
};

const injectStyles = () => {
  if (document.getElementById('ap-hr-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-hr-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-hr-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:16px 18px;animation:fadeUp .3s ease both;transition:box-shadow .15s;}
    .ap-hr-card:hover{box-shadow:0 2px 12px rgba(45,80,22,.08);}
    .ap-hr-input{width:100%;padding:10px 13px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:14px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-hr-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.1);}
    .ap-tab-btn{padding:8px 18px;border:2px solid #D4C9B0;border-radius:9px;
      background:#FFFEF9;cursor:pointer;font-size:13px;font-family:'Georgia',serif;
      font-weight:600;transition:all .15s;}
    .ap-tab-btn.active{border-color:#2D5016;background:#E8F5D0;color:#1B3A0F;}
  `;
  document.head.appendChild(s);
};

const S: Record<string, React.CSSProperties> = {
  page:   { fontFamily:"'Georgia','Times New Roman',serif" },
  lbl:    { display:'block', fontSize:12, fontWeight:600, color:'#2D4A1E', marginBottom:6, textTransform:'uppercase' as const, letterSpacing:'0.4px' },
  spin:   { width:16, height:16, border:'2px solid #D4C9B0', borderTop:'2px solid #2D5016', borderRadius:'50%', animation:'spin .8s linear infinite', display:'inline-block' },
  stitle: { fontSize:10, fontWeight:700, textTransform:'uppercase' as const, letterSpacing:'1.5px', color:'#5A7A3E', marginBottom:14, paddingBottom:8, borderBottom:'1.5px solid #D4C9B0' },
};

const HealthRecords: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const userType = useSelector((s: RootState) => s.auth.user_type);
  const [tab,       setTab]       = useState<'records'|'certs'>('records');
  const [records,   setRecords]   = useState<HealthRecord[]>([]);
  const [certs,     setCerts]     = useState<Certificate[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [animals,   setAnimals]   = useState<any[]>([]);
  const [showForm,  setShowForm]  = useState(false);
  const [showCert,  setShowCert]  = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [filterAnimal, setFilter] = useState('');
  const [hrForm, setHrForm] = useState<Record<string,string>>({
    animal: '', record_type: 'VACCINATION',
    service_date: new Date().toISOString().slice(0,10),
    next_due_date: '', diagnosis: '', treatment_given: '',
    medication_used: '', dosage: '', notes: '',
  });
  const [certForm, setCertForm] = useState<Record<string,string>>({
    animal: '', certificate_number: '',
    valid_until: '', is_valid: 'true',
  });

  useEffect(() => {
    injectStyles();
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, cRes, aRes] = await Promise.all([
        api.get('/health-records/'),
        api.get('/health-certificates/'),
        api.get('/livestock/'),
      ]);
      setRecords(rRes.data);
      setCerts(cRes.data);
      setAnimals(aRes.data);
    } finally { setLoading(false); }
  };

  const handleHrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string,any> = { ...hrForm };
      if (!payload.next_due_date) delete payload.next_due_date;
      await api.post('/health-records/', payload);
      setShowForm(false);
      setHrForm(p => ({ ...p, animal:'', diagnosis:'', treatment_given:'', medication_used:'', dosage:'', notes:'', next_due_date:'' }));
      loadAll();
    } finally { setSaving(false); }
  };

  const handleCertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/health-certificates/', { ...certForm, is_valid: certForm.is_valid === 'true' });
      setShowCert(false);
      setCertForm(p => ({ ...p, animal:'', certificate_number:'', valid_until:'' }));
      loadAll();
    } finally { setSaving(false); }
  };

  const filtered = filterAnimal
    ? records.filter(r => String(r.animal) === filterAnimal)
    : records;

  const animalName = (id: number | string) => {
    const a = animals.find(a => a.id === Number(id));
    return a ? `${a.tag_id} (${a.species})` : `Animal #${id}`;
  };

  return (
    <div style={S.page}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:24 }}>
        <div>
          <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>Health Records</h2>
          <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
            {userType === 'VET' ? 'Manage vaccinations, treatments and certificates for all animals' : 'Health records for your animals'}
          </p>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          {userType === 'VET' && (
            <>
              <button onClick={() => { setShowForm(!showForm); setShowCert(false); }}
                style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'10px 18px',
                  background:showForm?'#F5F0E8':'linear-gradient(135deg,#2D5016,#3B6B1A)',
                  color:showForm?'#5A7A3E':'#E8F5D0', border:showForm?'2px solid #D4C9B0':'none',
                  borderRadius:10, cursor:'pointer', fontSize:13, fontWeight:700, fontFamily:"'Georgia',serif" }}>
                {showForm ? '✕ Cancel' : '➕ Add Record'}
              </button>
              <button onClick={() => { setShowCert(!showCert); setShowForm(false); }}
                style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'10px 18px',
                  background:showCert?'#F5F0E8':'#6B21A8',
                  color:showCert?'#5A7A3E':'#fff', border:showCert?'2px solid #D4C9B0':'none',
                  borderRadius:10, cursor:'pointer', fontSize:13, fontWeight:700, fontFamily:"'Georgia',serif" }}>
                {showCert ? '✕ Cancel' : '📜 Issue Certificate'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stat pills */}
      <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap' }}>
        {[
          { icon:'💉', label:'Records',       val:records.length,                                               color:'#2D5016' },
          { icon:'📜', label:'Certificates',  val:certs.length,                                                 color:'#6B21A8' },
          { icon:'✅', label:'Valid Certs',   val:certs.filter(c=>c.is_valid&&new Date(c.valid_until)>=new Date()).length, color:'#166534' },
          { icon:'⚠️', label:'Expired',       val:certs.filter(c=>!c.is_valid||new Date(c.valid_until)<new Date()).length, color:'#991B1B' },
        ].map(p => (
          <div key={p.label} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 18px',
            borderRadius:10, border:'1.5px solid #E8E0D0', background:'#FFFEF9', fontFamily:"'Georgia',serif" }}>
            <span style={{ fontSize:20 }}>{p.icon}</span>
            <div>
              <div style={{ fontSize:18, fontWeight:700, color:p.color, lineHeight:1 }}>{p.val}</div>
              <div style={{ fontSize:11, color:'#7A8C6E' }}>{p.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Add health record form */}
      {showForm && (
        <form onSubmit={handleHrSubmit}
          style={{ background:'#F5F0E8', borderRadius:12, padding:'20px 22px', marginBottom:20, border:'1.5px solid #D4C9B0' }}>
          <div style={S.stitle}>New Health Record</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
            <div>
              <label style={S.lbl}>Animal *</label>
              <select className="ap-hr-input" value={hrForm.animal}
                onChange={e=>setHrForm(p=>({...p,animal:e.target.value}))} required>
                <option value="">Select animal</option>
                {animals.map(a=><option key={a.id} value={a.id}>{a.tag_id} ({a.species})</option>)}
              </select>
            </div>
            <div>
              <label style={S.lbl}>Record Type *</label>
              <select className="ap-hr-input" value={hrForm.record_type}
                onChange={e=>setHrForm(p=>({...p,record_type:e.target.value}))} required>
                {Object.keys(TYPE_META).map(t=><option key={t} value={t}>{t.charAt(0)+t.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div>
              <label style={S.lbl}>Service Date *</label>
              <input className="ap-hr-input" type="date" value={hrForm.service_date}
                onChange={e=>setHrForm(p=>({...p,service_date:e.target.value}))} required/>
            </div>
            <div>
              <label style={S.lbl}>Next Due Date</label>
              <input className="ap-hr-input" type="date" value={hrForm.next_due_date}
                onChange={e=>setHrForm(p=>({...p,next_due_date:e.target.value}))}/>
            </div>
            <div>
              <label style={S.lbl}>Diagnosis</label>
              <input className="ap-hr-input" value={hrForm.diagnosis}
                onChange={e=>setHrForm(p=>({...p,diagnosis:e.target.value}))} placeholder="Optional"/>
            </div>
            <div>
              <label style={S.lbl}>Medication</label>
              <input className="ap-hr-input" value={hrForm.medication_used}
                onChange={e=>setHrForm(p=>({...p,medication_used:e.target.value}))} placeholder="Optional"/>
            </div>
          </div>
          <div style={{ marginBottom:14 }}>
            <label style={S.lbl}>Treatment Given</label>
            <textarea className="ap-hr-input" value={hrForm.treatment_given}
              onChange={e=>setHrForm(p=>({...p,treatment_given:e.target.value}))}
              rows={2} placeholder="Describe treatment…" style={{resize:'vertical'}}/>
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={S.lbl}>Notes</label>
            <textarea className="ap-hr-input" value={hrForm.notes}
              onChange={e=>setHrForm(p=>({...p,notes:e.target.value}))}
              rows={2} placeholder="Additional notes…" style={{resize:'vertical'}}/>
          </div>
          <button type="submit" disabled={saving}
            style={{ padding:'11px 24px', background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
              color:'#E8F5D0', border:'none', borderRadius:10, cursor:saving?'not-allowed':'pointer',
              fontSize:14, fontWeight:700, fontFamily:"'Georgia',serif", opacity:saving?0.7:1,
              display:'flex', alignItems:'center', gap:8 }}>
            {saving?<><span style={S.spin}/>Saving…</>:'✓ Save Record'}
          </button>
        </form>
      )}

      {/* Issue certificate form */}
      {showCert && (
        <form onSubmit={handleCertSubmit}
          style={{ background:'#F3E8FF', borderRadius:12, padding:'20px 22px', marginBottom:20, border:'1.5px solid #D8B4FE' }}>
          <div style={{ ...S.stitle, color:'#6B21A8', borderColor:'#D8B4FE' }}>Issue Health Certificate</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
            <div>
              <label style={S.lbl}>Animal *</label>
              <select className="ap-hr-input" value={certForm.animal}
                onChange={e=>setCertForm(p=>({...p,animal:e.target.value}))} required>
                <option value="">Select animal</option>
                {animals.map(a=><option key={a.id} value={a.id}>{a.tag_id} ({a.species})</option>)}
              </select>
            </div>
            <div>
              <label style={S.lbl}>Certificate Number *</label>
              <input className="ap-hr-input" value={certForm.certificate_number}
                onChange={e=>setCertForm(p=>({...p,certificate_number:e.target.value}))}
                placeholder="e.g. KJD-CERT-001" required/>
            </div>
            <div>
              <label style={S.lbl}>Valid Until *</label>
              <input className="ap-hr-input" type="date" value={certForm.valid_until}
                onChange={e=>setCertForm(p=>({...p,valid_until:e.target.value}))} required/>
            </div>
          </div>
          <button type="submit" disabled={saving}
            style={{ padding:'11px 24px', background:'#6B21A8', color:'#fff',
              border:'none', borderRadius:10, cursor:saving?'not-allowed':'pointer',
              fontSize:14, fontWeight:700, fontFamily:"'Georgia',serif", opacity:saving?0.7:1 }}>
            {saving?'Saving…':'📜 Issue Certificate'}
          </button>
        </form>
      )}

      {/* Tabs */}
      <div style={{ display:'flex', gap:10, marginBottom:20 }}>
        <button className={`ap-tab-btn${tab==='records'?' active':''}`} onClick={()=>setTab('records')}>
          💉 Health Records ({records.length})
        </button>
        <button className={`ap-tab-btn${tab==='certs'?' active':''}`} onClick={()=>setTab('certs')}>
          📜 Certificates ({certs.length})
        </button>
      </div>

      {/* Animal filter */}
      {tab === 'records' && animals.length > 0 && (
        <div style={{ marginBottom:16 }}>
          <select className="ap-hr-input" style={{ maxWidth:280 }} value={filterAnimal}
            onChange={e=>setFilter(e.target.value)}>
            <option value="">All animals</option>
            {animals.map(a=><option key={a.id} value={a.id}>{a.tag_id} ({a.species})</option>)}
          </select>
        </div>
      )}

      {loading && [1,2,3].map(i=>(
        <div key={i} style={{height:70,background:'#E8E0D0',borderRadius:12,marginBottom:10,opacity:1-i*.2}}/>
      ))}

      {/* Records list */}
      {tab === 'records' && !loading && (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.length === 0 && (
            <div style={{ textAlign:'center', padding:'40px', color:'#9AA88A', fontStyle:'italic' }}>
              No health records found
            </div>
          )}
          {filtered.map((rec, i) => {
            const tm = TYPE_META[rec.record_type] ?? TYPE_META.CHECKUP;
            return (
              <div key={rec.id} className="ap-hr-card" style={{ animationDelay:`${i*.04}s`, borderLeft:`4px solid ${tm.bg}` }}>
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:40, height:40, borderRadius:10, background:tm.bg,
                      display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                      {tm.icon}
                    </div>
                    <div>
                      <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:3 }}>
                        <span style={{ fontSize:13, fontWeight:700, padding:'2px 10px', borderRadius:12, background:tm.bg, color:tm.color }}>
                          {rec.record_type.charAt(0)+rec.record_type.slice(1).toLowerCase()}
                        </span>
                        <span style={{ fontSize:13, color:'#1B3A0F', fontWeight:600 }}>{animalName(rec.animal)}</span>
                      </div>
                      <div style={{ fontSize:12, color:'#7A8C6E' }}>
                        {new Date(rec.service_date).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}
                        {rec.veterinarian_name && ` · Dr. ${rec.veterinarian_name}`}
                      </div>
                    </div>
                  </div>
                  {rec.next_due_date && (
                    <span style={{ fontSize:12, color:'#854D0E', background:'#FEF9C3', padding:'2px 10px', borderRadius:12, border:'1px solid #FDE047' }}>
                      Next: {new Date(rec.next_due_date).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}
                    </span>
                  )}
                </div>
                {(rec.diagnosis||rec.treatment_given||rec.notes) && (
                  <div style={{ marginTop:10, display:'flex', flexDirection:'column', gap:3 }}>
                    {rec.diagnosis && <div style={{ fontSize:13, color:'#5A7A3E' }}><strong>Diagnosis:</strong> {rec.diagnosis}</div>}
                    {rec.treatment_given && <div style={{ fontSize:13, color:'#5A7A3E' }}><strong>Treatment:</strong> {rec.treatment_given}</div>}
                    {rec.notes && <div style={{ fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>{rec.notes}</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Certificates list */}
      {tab === 'certs' && !loading && (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {certs.length === 0 && (
            <div style={{ textAlign:'center', padding:'40px', color:'#9AA88A', fontStyle:'italic' }}>
              No certificates issued yet
            </div>
          )}
          {certs.map((cert, i) => {
            const expired = !cert.is_valid || new Date(cert.valid_until) < new Date();
            return (
              <div key={cert.id} className="ap-hr-card" style={{ animationDelay:`${i*.04}s`,
                borderLeft:`4px solid ${expired?'#FCA5A5':'#86EFAC'}` }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <span style={{ fontSize:28 }}>📜</span>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700, color:'#1B3A0F', marginBottom:2 }}>
                        {cert.certificate_number}
                      </div>
                      <div style={{ fontSize:12, color:'#5A7A3E' }}>
                        {animalName(cert.animal)}
                        {cert.issued_by_name && ` · Issued by Dr. ${cert.issued_by_name}`}
                      </div>
                      <div style={{ fontSize:11, color:'#9AA88A', marginTop:2 }}>
                        Issued: {new Date(cert.issued_date).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <span style={{ fontSize:12, fontWeight:700, padding:'3px 12px', borderRadius:20,
                      background:expired?'#FEE2E2':'#DCFCE7',
                      color:expired?'#991B1B':'#166534',
                      border:`1px solid ${expired?'#FCA5A5':'#86EFAC'}` }}>
                      {expired ? '⚠️ Expired' : '✅ Valid'}
                    </span>
                    <div style={{ fontSize:12, color:'#7A8C6E', marginTop:4 }}>
                      Valid until: <strong>{new Date(cert.valid_until).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}</strong>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HealthRecords;