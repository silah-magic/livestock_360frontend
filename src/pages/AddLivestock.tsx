import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { addLivestock, clearSubmitError } from '../features/livestock/livestockSlice';
import {
  Beef,
  PawPrint,
  CircleCheck,
  AlertTriangle,
  ShieldAlert,
  MapPin,
  Camera,
  Check,
  X,
  ArrowLeft,
} from 'lucide-react';

const SPECIES_OPTIONS = ['CATTLE','GOAT','SHEEP'];
const speciesIcon = (species: string) => {
  switch (species) {
    case 'CATTLE':
      return <Beef size={28} color="#2D5016" />;

    case 'GOAT':
    case 'SHEEP':
      return <Beef size={28} color="#2D5016" />;

    default:
      return <PawPrint size={28} color="#2D5016" />;
  }
};

const HEALTH_OPTIONS = [
  {
    value:'GREEN',
    label:'Healthy',
    icon:<CircleCheck size={20} color="#166534" />,
    color:'#166534',
    bg:'#DCFCE7',
    border:'#86EFAC'
  },
  {
    value:'YELLOW',
    label:'Due Soon',
    icon:<AlertTriangle size={20} color="#854D0E" />,
    color:'#854D0E',
    bg:'#FEF9C3',
    border:'#FDE047'
  },
  {
    value:'RED',
    label:'Needs Care',
    icon:<ShieldAlert size={20} color="#991B1B" />,
    color:'#991B1B',
    bg:'#FEE2E2',
    border:'#FCA5A5'
  },
];


const injectStyles = () => {
  if (document.getElementById('ap-addlv-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-addlv-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-lv-input{width:100%;padding:12px 14px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:15px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s,box-shadow .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-lv-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.13);}
    .ap-lv-input.err{border-color:#DC2626!important;}
    .ap-sp-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:6px;padding:14px 10px;border:2px solid #D4C9B0;border-radius:10px;
      background:#FFFEF9;cursor:pointer;transition:all .15s;font-family:'Georgia',serif;}
    .ap-sp-btn:hover{border-color:#3B6B1A;background:#F0F7E8;}
    .ap-sp-btn.sel{border-color:#2D5016;background:#E8F5D0;}
    .ap-hl-btn{flex:1;padding:14px 12px;border:2px solid #D4C9B0;border-radius:10px;
      cursor:pointer;transition:all .15s;font-family:'Georgia',serif;
      display:flex;align-items:center;gap:10px;background:#FFFEF9;}
    .ap-hl-btn:hover{transform:translateY(-1px);box-shadow:0 2px 8px rgba(0,0,0,.06);}
    .ap-upload{border:2px dashed #D4C9B0;border-radius:10px;padding:24px;
      text-align:center;cursor:pointer;transition:border-color .2s,background .2s;}
    .ap-upload:hover{border-color:#3B6B1A;background:#F0F7E8;}
    .ap-submit:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:    {fontFamily:"'Georgia','Times New Roman',serif"},
  card:    {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'32px 36px',animation:'fadeUp .35s ease both',maxWidth:700},
  h2:      {fontSize:22,fontWeight:700,color:'#1B3A0F',margin:'0 0 4px'},
  sub:     {fontSize:13,color:'#7A8C6E',fontStyle:'italic',margin:'0 0 28px'},
  sec:     {marginBottom:24},
  stitle:  {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',color:'#5A7A3E',marginBottom:14,paddingBottom:8,borderBottom:'1.5px solid #D4C9B0'},
  two:     {display:'grid',gridTemplateColumns:'1fr 1fr',gap:16},
  fg:      {marginBottom:16},
  lbl:     {display:'block',fontSize:12,fontWeight:600,color:'#2D4A1E',marginBottom:6,textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  ferr:    {fontSize:12,color:'#DC2626',marginTop:4,display:'block'},
  errbox:  {background:'#FEF2F2',border:'1px solid #FECACA',borderLeft:'4px solid #DC2626',borderRadius:8,padding:'12px 16px',marginBottom:20,color:'#991B1B',fontSize:14,lineHeight:1.5 as any},
  spin:    {width:16,height:16,border:'2px solid rgba(232,245,208,.3)',borderTop:'2px solid #E8F5D0',borderRadius:'50%',animation:'spin .8s linear infinite',display:'inline-block'},
};

const AddLivestock: React.FC = () => {
  const dispatch  = useDispatch<AppDispatch>();
  const navigate  = useNavigate();
  const fileRef   = useRef<HTMLInputElement>(null);
  const { submitting, submitError } = useSelector((s: RootState) => s.livestock);

  const [form, setForm]             = useState({tag_id:'',species:'',breed:'',birth_date:'',colour:''});
  const [health, setHealth]         = useState<'GREEN'|'YELLOW'|'RED'>('GREEN');
  const [imgFile,  setImgFile]      = useState<File|null>(null);
  const [imgPrev,  setImgPrev]      = useState<string|null>(null);
  const [errs,     setErrs]         = useState<Record<string,string>>({});
  const [gps,      setGps]          = useState<'idle'|'loading'|'ok'|'error'>('idle');
  const [loc,      setLoc]          = useState<{lat:number;lng:number}|null>(null);

  useEffect(() => { injectStyles(); dispatch(clearSubmitError()); getGPS(); }, []);

  const getGPS = () => {
    if (!navigator.geolocation) { setGps('error'); return; }
    setGps('loading');
    navigator.geolocation.getCurrentPosition(
      p => { setLoc({lat:p.coords.latitude,lng:p.coords.longitude}); setGps('ok'); },
      () => setGps('error'),
      { timeout:10000, maximumAge:60000 }
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const {name,value} = e.target;
    setForm(p=>({...p,[name]:value}));
    if (errs[name]) setErrs(p=>({...p,[name]:''}));
  };

  const handleImg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if(!f) return;
    setImgFile(f);
    const r = new FileReader();
    r.onload = () => setImgPrev(r.result as string);
    r.readAsDataURL(f);
  };

  const validate = () => {
    const e: Record<string,string> = {};
    if (!form.tag_id.trim()) e.tag_id  = 'Tag ID is required';
    if (!form.species)       e.species = 'Please select a species';
    setErrs(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const data = new FormData();
    data.append('tag_id',         form.tag_id.trim());
    data.append('species',        form.species);
    data.append('breed',          form.breed);
    data.append('birth_date',     form.birth_date);
    data.append('colour',         form.colour);
    data.append('health_status',  health);
    // ✅ FIX: Always send current_location — this was the "field required" error
    const pt = loc ? `POINT(${loc.lng} ${loc.lat})` : 'POINT(36.7820 -1.8500)';
    data.append('current_location', pt);
    if (imgFile) data.append('image', imgFile);
    try {
      await dispatch(addLivestock(data)).unwrap();
      navigate('/livestock');
    } catch { /* error shown below */ }
  };

  return (
    <div style={S.page}>
      <div style={{marginBottom:20,fontSize:13,color:'#7A8C6E'}}>
        <Link to="/livestock" style={{color:'#2D5016',textDecoration:'none',fontWeight:600}}>← My Livestock</Link>
        {' / Add Animal'}
      </div>

      <div style={S.card}>
        <h2 style={S.h2}>Register New Animal</h2>
        <p style={S.sub}>Your GPS location is captured automatically for transport pooling.</p>

        {submitError && <div style={S.errbox}><strong>Could not save animal</strong><br/>{submitError}</div>}

        <form onSubmit={handleSubmit} noValidate>

          {/* Species */}
          <div style={S.sec}>
            <div style={S.stitle}>Species *</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10}}>
              {SPECIES_OPTIONS.map(sp=>(
                <button key={sp} type="button" className={`ap-sp-btn${form.species===sp?' sel':''}`}
                  onClick={()=>{setForm(p=>({...p,species:sp}));setErrs(p=>({...p,species:''}));}}
                  disabled={submitting}>
                  <span>{speciesIcon(sp)}</span>
                  <span style={{fontSize:12,fontWeight:form.species===sp?700:400,color:form.species===sp?'#1B3A0F':'#5A7A3E'}}>{sp}</span>
                </button>
              ))}
            </div>
            {errs.species && <span style={S.ferr}>{errs.species}</span>}
          </div>

          {/* Health Status */}
          <div style={S.sec}>
            <div style={S.stitle}>Health Status *</div>
            <div style={{display:'flex',gap:12}}>
              {HEALTH_OPTIONS.map(h=>(
                <button key={h.value} type="button" className="ap-hl-btn"
                  onClick={()=>setHealth(h.value as any)} disabled={submitting}
                  style={{borderColor:health===h.value?h.border:'#D4C9B0',background:health===h.value?h.bg:'#FFFEF9'}}>
                  <span>{h.icon}</span>
                  <div>
                    <div style={{fontSize:13,fontWeight:700,color:health===h.value?h.color:'#5A7A3E'}}>{h.label}</div>
                    <div style={{fontSize:11,color:'#9AA88A'}}>{h.value}</div>
                  </div>
                 {health===h.value && (
  <span style={{marginLeft:'auto'}}>
    <Check size={18} color={h.color} />
  </span>
)}
                </button>
              ))}
            </div>
          </div>

          {/* Identity */}
          <div style={S.sec}>
            <div style={S.stitle}>Identity</div>
            <div style={S.two}>
              <div style={S.fg}>
                <label style={S.lbl}>Tag ID *</label>
                <input className={`ap-lv-input${errs.tag_id?' err':''}`} name="tag_id"
                  value={form.tag_id} onChange={handleChange} placeholder="e.g. KJD-001" disabled={submitting}/>
                {errs.tag_id && <span style={S.ferr}>{errs.tag_id}</span>}
              </div>
              <div style={S.fg}>
                <label style={S.lbl}>Breed</label>
                <input className="ap-lv-input" name="breed" value={form.breed}
                  onChange={handleChange} placeholder="e.g. Boer, Friesian" disabled={submitting}/>
              </div>
            </div>
            <div style={S.two}>
              <div style={S.fg}>
                <label style={S.lbl}>Birth Date</label>
                <input className="ap-lv-input" name="birth_date" type="date"
                  value={form.birth_date} onChange={handleChange} disabled={submitting}/>
              </div>
              <div style={S.fg}>
                <label style={S.lbl}>Colour</label>
                <input className="ap-lv-input" name="colour" value={form.colour}
                  onChange={handleChange} placeholder="e.g. Brown, Black & White" disabled={submitting}/>
              </div>
            </div>
          </div>

          {/* GPS */}
          <div style={S.sec}>
            <div style={S.stitle}>Current Location</div>
            {(gps==='idle'||gps==='loading') && (
              <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',background:'#F5F0E8',borderRadius:9,border:'1.5px solid #D4C9B0',fontFamily:"'Georgia',serif",fontSize:13,color:'#5A7A3E'}}>
                <span style={{...S.spin,border:'2px solid #D4C9B0',borderTop:'2px solid #2D5016'}}/>
                Detecting your GPS location…
              </div>
            )}
            {gps==='ok' && loc && (
              <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',background:'#DCFCE7',borderRadius:9,border:'1.5px solid #86EFAC',fontFamily:"'Georgia',serif"}}>
                <MapPin size={20} color="#166534" />
                <div>
                  <div style={{fontWeight:700,color:'#166534',fontSize:13}}>Location captured</div>
                  <div style={{fontSize:12,color:'#16A34A'}}>{loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}</div>
                </div>
                <button type="button" onClick={getGPS} style={{marginLeft:'auto',fontSize:12,color:'#2D5016',background:'none',border:'none',cursor:'pointer',textDecoration:'underline',fontFamily:"'Georgia',serif"}}>Refresh</button>
              </div>
            )}
            {gps==='error' && (
              <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',background:'#FEF9C3',borderRadius:9,border:'1.5px solid #FDE047',fontFamily:"'Georgia',serif"}}>
               <AlertTriangle size={20} color="#854D0E" />
                <div>
                  <div style={{fontWeight:700,color:'#854D0E',fontSize:13}}>GPS unavailable</div>
                  <div style={{fontSize:12,color:'#A16207'}}>Using Kajiado centre as fallback</div>
                </div>
                <button type="button" onClick={getGPS} style={{marginLeft:'auto',fontSize:12,color:'#854D0E',background:'none',border:'none',cursor:'pointer',textDecoration:'underline',fontFamily:"'Georgia',serif"}}>Retry</button>
              </div>
            )}
          </div>

          {/* Photo */}
          <div style={S.sec}>
            <div style={S.stitle}>Photo (optional)</div>
            {imgPrev ? (
              <div style={{position:'relative',display:'inline-block'}}>
                <img src={imgPrev} alt="Preview" style={{width:160,height:120,objectFit:'cover',borderRadius:10,border:'2px solid #D4C9B0'}}/>
                <button type="button" onClick={()=>{setImgFile(null);setImgPrev(null);}}
                  style={{
  position:'absolute',
  top:-8,
  right:-8,
  width:24,
  height:24,
  borderRadius:'50%',
  background:'#DC2626',
  color:'#fff',
  border:'none',
  cursor:'pointer',
  display:'flex',
  alignItems:'center',
  justifyContent:'center'
}}
>
  <X size={14} />×</button>
              </div>
            ) : (
              <div className="ap-upload" onClick={()=>fileRef.current?.click()}>
                <div style={{marginBottom:8}}>
  <Camera size={32} color="#2D5016" />
</div>
                <div style={{fontSize:14,color:'#5A7A3E',fontFamily:"'Georgia',serif"}}>Click to upload a photo</div>
                <div style={{fontSize:12,color:'#9AA88A',marginTop:4}}>JPG, PNG or WEBP</div>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImg} style={{display:'none'}}/>
          </div>

          {/* Actions */}
          <div style={{display:'flex',gap:12,marginTop:4}}>
            <button type="submit" className="ap-submit" disabled={submitting}
              style={{flex:1,padding:'13px',background:'linear-gradient(135deg,#2D5016 0%,#3B6B1A 100%)',
                color:'#E8F5D0',border:'none',borderRadius:10,fontSize:15,fontWeight:700,
                cursor:submitting?'not-allowed':'pointer',opacity:submitting?0.7:1,
                display:'flex',alignItems:'center',justifyContent:'center',gap:10,
                transition:'opacity .2s,transform .15s',fontFamily:"'Georgia',serif"}}>
              {submitting ? (
  <>
    <span style={S.spin}/>
    Saving…
  </>
) : (
  <>
    <Check size={18} />
    Register Animal
  </>
)}
            </button>
            <button type="button" onClick={()=>navigate('/livestock')} disabled={submitting}
              style={{padding:'13px 22px',background:'#F5F0E8',color:'#5A7A3E',
                border:'2px solid #D4C9B0',borderRadius:10,fontSize:14,fontWeight:600,
                cursor:'pointer',fontFamily:"'Georgia',serif"}}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLivestock;