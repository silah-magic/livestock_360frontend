import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import api from '../services/api';
import { fetchHealthRecords, addHealthRecord, HealthRecord } from '../features/health/healthSlice';

const HEALTH = {
  GREEN:  { label:'Healthy',    color:'#166534', bg:'#DCFCE7', border:'#86EFAC',  icon:'🟢' },
  YELLOW: { label:'Due Soon',   color:'#854D0E', bg:'#FEF9C3', border:'#FDE047',  icon:'🟡' },
  RED:    { label:'Needs Care', color:'#991B1B', bg:'#FEE2E2', border:'#FCA5A5',  icon:'🔴' },
};
const RECORD_TYPES = ['VACCINATION','TREATMENT','CHECKUP','CERTIFICATION'];
const SPECIES_ICON: Record<string,string> = {
  cattle:'🐄',cow:'🐄',goat:'🐐',sheep:'🐑',camel:'🐪',donkey:'🫏',pig:'🐷',horse:'🐴',
};

const injectStyles = () => {
  if (document.getElementById('ap-detail-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-detail-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-d-input{width:100%;padding:11px 13px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:14px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-d-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.1);}
    .ap-rec-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:10px;padding:16px 18px;
      animation:fadeUp .3s ease both;}
    .ap-stat-edit-btn{padding:6px 14px;border:2px solid;border-radius:8px;cursor:pointer;
      font-size:12px;font-weight:700;font-family:'Georgia',serif;transition:all .15s;}
    .ap-stat-edit-btn:hover{transform:translateY(-1px);}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:   {fontFamily:"'Georgia','Times New Roman',serif"},
  card:   {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'28px 32px',marginBottom:20,animation:'fadeUp .3s ease both'},
  stitle: {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',color:'#5A7A3E',marginBottom:14,paddingBottom:8,borderBottom:'1.5px solid #D4C9B0'},
  lbl:    {display:'block',fontSize:12,fontWeight:600,color:'#2D4A1E',marginBottom:6,textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  spin:   {width:16,height:16,border:'2px solid rgba(0,0,0,.1)',borderTop:'2px solid #2D5016',borderRadius:'50%',animation:'spin .8s linear infinite',display:'inline-block'},
};

const LivestockDetail: React.FC = () => {
  const { id }   = useParams<{id:string}>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const [animal,       setAnimal]       = useState<any>(null);
  const [animalLoading,setAnimalLoading]= useState(true);
  const [editHealth,   setEditHealth]   = useState(false);
  const [savingHealth, setSavingHealth] = useState(false);
  const [newHealth,    setNewHealth]    = useState<string>('');
  const [showForm,     setShowForm]     = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [hrForm, setHrForm] = useState<Partial<HealthRecord>>({
    animal: parseInt(id!),
    record_type: 'VACCINATION',
    service_date: new Date().toISOString().slice(0,10),
  });

  const { records, loading: hrLoading } = useSelector((s: RootState) => s.health);

  useEffect(() => {
    injectStyles();
    api.get(`/livestock/${id}/`).then(r=>{ setAnimal(r.data); setNewHealth(r.data.health_status); setAnimalLoading(false); });
    dispatch(fetchHealthRecords(parseInt(id!)));
  }, [id, dispatch]);

  const handleHealthSave = async () => {
    setSavingHealth(true);
    try {
      const r = await api.patch(`/livestock/${id}/`, { health_status: newHealth });
      setAnimal(r.data);
      setEditHealth(false);
    } finally { setSavingHealth(false); }
  };

  const handleHrChange = (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) => {
    setHrForm(p=>({...p,[e.target.name]:e.target.value}));
  };

  const handleHrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dispatch(addHealthRecord(hrForm as HealthRecord));
      setShowForm(false);
      setHrForm({ animal:parseInt(id!), record_type:'VACCINATION', service_date:new Date().toISOString().slice(0,10) });
      dispatch(fetchHealthRecords(parseInt(id!)));
    } finally { setSaving(false); }
  };

  if (animalLoading) return (
    <div style={{fontFamily:"'Georgia',serif"}}>
      {[1,2,3].map(i=>(
        <div key={i} style={{height:80,background:'#E8E0D0',borderRadius:12,marginBottom:12,opacity:1-i*.2}}/>
      ))}
    </div>
  );

  const hs = HEALTH[animal.health_status as keyof typeof HEALTH] ?? HEALTH.RED;
  const spIcon = SPECIES_ICON[animal.species?.toLowerCase()] ?? '🐾';

  return (
    <div style={S.page}>
      {/* Breadcrumb */}
      <div style={{marginBottom:20,fontSize:13,color:'#7A8C6E'}}>
        <Link to="/livestock" style={{color:'#2D5016',textDecoration:'none',fontWeight:600}}>← My Livestock</Link>
        {` / ${animal.tag_id}`}
      </div>

      {/* ── Animal hero card ── */}
      <div style={{...S.card, borderLeft:'4px solid '+hs.border}}>
        <div style={{display:'flex',alignItems:'flex-start',gap:20,flexWrap:'wrap'}}>
          {/* Species icon / image */}
          <div style={{width:80,height:80,borderRadius:16,background:'#F0F7E8',
            display:'flex',alignItems:'center',justifyContent:'center',fontSize:40,flexShrink:0,
            border:'2px solid #D4C9B0',overflow:'hidden'}}>
            {animal.image
              ? <img src={animal.image} alt={animal.tag_id} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
              : spIcon}
          </div>

          {/* Main info */}
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:8}}>
              <h2 style={{margin:0,fontSize:22,fontWeight:700,color:'#1B3A0F'}}>{animal.tag_id}</h2>
              <span style={{padding:'3px 12px',borderRadius:20,fontSize:12,fontWeight:700,
                background:hs.bg,color:hs.color,border:`1px solid ${hs.border}`}}>
                {hs.icon} {hs.label}
              </span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:'6px 24px'}}>
              {[['Species',animal.species],['Breed',animal.breed||'—'],
                ['Birth Date',animal.birth_date||'—'],['Colour',animal.colour||'—']
              ].map(([k,v])=>(
                <div key={k}>
                  <div style={{fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'1px',color:'#9AA88A'}}>{k}</div>
                  <div style={{fontSize:14,color:'#1B3A0F',fontWeight:600,marginTop:2}}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Edit health status button */}
          <div style={{flexShrink:0}}>
            {!editHealth ? (
              <button className="ap-stat-edit-btn"
                onClick={()=>setEditHealth(true)}
                style={{borderColor:hs.border,color:hs.color,background:hs.bg}}>
                ✏️ Edit Status
              </button>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:8,minWidth:180}}>
                <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'1px',color:'#5A7A3E'}}>Update Status</div>
                {Object.entries(HEALTH).map(([val,meta])=>(
                  <button key={val} type="button" className="ap-stat-edit-btn"
                    onClick={()=>setNewHealth(val)}
                    style={{borderColor:newHealth===val?meta.border:'#D4C9B0',
                      background:newHealth===val?meta.bg:'#FFFEF9',color:newHealth===val?meta.color:'#5A7A3E',
                      textAlign:'left',padding:'8px 14px'}}>
                    {meta.icon} {meta.label}
                    {newHealth===val&&<span style={{marginLeft:6}}>✓</span>}
                  </button>
                ))}
                <div style={{display:'flex',gap:8,marginTop:4}}>
                  <button onClick={handleHealthSave} disabled={savingHealth}
                    style={{flex:1,padding:'8px',background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                      color:'#E8F5D0',border:'none',borderRadius:8,cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:"'Georgia',serif"}}>
                    {savingHealth?'Saving…':'Save'}
                  </button>
                  <button onClick={()=>setEditHealth(false)}
                    style={{padding:'8px 12px',background:'#F5F0E8',color:'#5A7A3E',
                      border:'2px solid #D4C9B0',borderRadius:8,cursor:'pointer',fontSize:13,fontFamily:"'Georgia',serif"}}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Health Records ── */}
      <div style={S.card}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20,flexWrap:'wrap',gap:10}}>
          <div>
            <div style={S.stitle}>Health Records</div>
            <span style={{fontSize:12,color:'#7A8C6E',fontStyle:'italic'}}>
              {records.length} record{records.length!==1?'s':''} on file
            </span>
          </div>
          <button onClick={()=>setShowForm(!showForm)}
            style={{display:'flex',alignItems:'center',gap:8,padding:'10px 18px',
              background:showForm?'#F5F0E8':'linear-gradient(135deg,#2D5016,#3B6B1A)',
              color:showForm?'#5A7A3E':'#E8F5D0',border:showForm?'2px solid #D4C9B0':'none',
              borderRadius:10,cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:"'Georgia',serif"}}>
            {showForm?'✕ Cancel':'➕ Add Record'}
          </button>
        </div>

        {/* Add record form */}
        {showForm && (
          <form onSubmit={handleHrSubmit}
            style={{background:'#F5F0E8',borderRadius:12,padding:'20px 22px',marginBottom:20,border:'1.5px solid #D4C9B0'}}>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
              <div>
                <label style={S.lbl}>Record Type *</label>
                <select name="record_type" value={hrForm.record_type} onChange={handleHrChange}
                  className="ap-d-input" required>
                  {RECORD_TYPES.map(t=><option key={t} value={t}>{t.charAt(0)+t.slice(1).toLowerCase()}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>Service Date *</label>
                <input className="ap-d-input" type="date" name="service_date"
                  value={hrForm.service_date} onChange={handleHrChange} required/>
              </div>
              <div>
                <label style={S.lbl}>Next Due Date</label>
                <input className="ap-d-input" type="date" name="next_due_date"
                  value={(hrForm as any).next_due_date||''} onChange={handleHrChange}/>
              </div>
              <div>
                <label style={S.lbl}>Diagnosis</label>
                <input className="ap-d-input" name="diagnosis"
                  value={(hrForm as any).diagnosis||''} onChange={handleHrChange} placeholder="Optional"/>
              </div>
              <div>
                <label style={S.lbl}>Medication</label>
                <input className="ap-d-input" name="medication_used"
                  value={(hrForm as any).medication_used||''} onChange={handleHrChange} placeholder="Optional"/>
              </div>
              <div>
                <label style={S.lbl}>Dosage</label>
                <input className="ap-d-input" name="dosage"
                  value={(hrForm as any).dosage||''} onChange={handleHrChange} placeholder="Optional"/>
              </div>
            </div>
            <div style={{marginBottom:14}}>
              <label style={S.lbl}>Treatment Given</label>
              <textarea className="ap-d-input" name="treatment_given"
                value={(hrForm as any).treatment_given||''} onChange={handleHrChange}
                rows={2} placeholder="Describe treatment…" style={{resize:'vertical'}}/>
            </div>
            <div style={{marginBottom:16}}>
              <label style={S.lbl}>Notes</label>
              <textarea className="ap-d-input" name="notes"
                value={(hrForm as any).notes||''} onChange={handleHrChange}
                rows={2} placeholder="Additional notes…" style={{resize:'vertical'}}/>
            </div>
            <button type="submit" disabled={saving}
              style={{padding:'11px 24px',background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                color:'#E8F5D0',border:'none',borderRadius:10,cursor:saving?'not-allowed':'pointer',
                fontSize:14,fontWeight:700,fontFamily:"'Georgia',serif",opacity:saving?0.7:1,
                display:'flex',alignItems:'center',gap:8}}>
              {saving?<><span style={S.spin}/>Saving…</>:'✓ Save Record'}
            </button>
          </form>
        )}

        {/* Records list */}
        {hrLoading ? (
          <div style={{display:'flex',alignItems:'center',gap:10,padding:16,color:'#5A7A3E',fontFamily:"'Georgia',serif"}}>
            <span style={S.spin}/>Loading records…
          </div>
        ) : records.length === 0 ? (
          <div style={{textAlign:'center',padding:'40px 20px',color:'#9AA88A',fontStyle:'italic',fontFamily:"'Georgia',serif"}}>
            No health records yet. Add the first record above.
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {records.map((rec,i)=>{
              const typeColors: Record<string,{bg:string,color:string}> = {
                VACCINATION:{bg:'#DCFCE7',color:'#166534'},
                TREATMENT:  {bg:'#FEE2E2',color:'#991B1B'},
                CHECKUP:    {bg:'#DBEAFE',color:'#1E40AF'},
                CERTIFICATION:{bg:'#F3E8FF',color:'#6B21A8'},
              };
              const tc = typeColors[rec.record_type]??{bg:'#F5F0E8',color:'#5A7A3E'};
              return (
                <div key={rec.id} className="ap-rec-card" style={{animationDelay:`${i*.04}s`}}>
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <span style={{padding:'3px 12px',borderRadius:20,fontSize:11,fontWeight:700,
                        background:tc.bg,color:tc.color}}>
                        {rec.record_type.charAt(0)+rec.record_type.slice(1).toLowerCase()}
                      </span>
                      <span style={{fontSize:13,color:'#1B3A0F',fontWeight:600}}>
                        {new Date(rec.service_date).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}
                      </span>
                    </div>
                    {rec.next_due_date && (
                      <span style={{fontSize:12,color:'#854D0E',background:'#FEF9C3',
                        padding:'2px 10px',borderRadius:12,border:'1px solid #FDE047'}}>
                        Next: {new Date(rec.next_due_date).toLocaleDateString('en-KE',{day:'numeric',month:'short',year:'numeric'})}
                      </span>
                    )}
                  </div>
                  {(rec.diagnosis||(rec as any).treatment_given||rec.notes) && (
                    <div style={{marginTop:10,display:'flex',flexDirection:'column',gap:4}}>
                      {rec.diagnosis && <div style={{fontSize:13,color:'#5A7A3E'}}><strong>Diagnosis:</strong> {rec.diagnosis}</div>}
                      {(rec as any).treatment_given && <div style={{fontSize:13,color:'#5A7A3E'}}><strong>Treatment:</strong> {(rec as any).treatment_given}</div>}
                      {rec.notes && <div style={{fontSize:13,color:'#7A8C6E',fontStyle:'italic'}}>{rec.notes}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Link to="/livestock" style={{display:'inline-flex',alignItems:'center',gap:6,
        color:'#2D5016',textDecoration:'none',fontSize:13,fontWeight:600,fontFamily:"'Georgia',serif"}}>
        ← Back to Livestock
      </Link>
    </div>
  );
};

export default LivestockDetail;