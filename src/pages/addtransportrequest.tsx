import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { addTransportRequest, clearSubmitError } from '../features/transport/transportSlice';
import {
  Sunrise,
  Sun,
  Clock3,
  Truck,
  TruckIcon,
  MapPin,
  AlertTriangle,
  Radio,
  Warehouse,
  Coins,
  ArrowLeft,
  Check,
} from 'lucide-react';

const MARKETS = [
  'Kajiado Market', 'Kiserian Market', 'Ngong Market',
  'Isinya Market',  'Namanga Market',  'Loitokitok Market',
  'Bissil Market',  'Ilbisil Market',  'Other',
];

const TIME_WINDOWS = [
  {
    value:'MORNING',
    label:'Morning',
    icon:<Sunrise size={18} color="#2D5016" />,
    sub:'Before noon'
  },
  {
    value:'AFTERNOON',
    label:'Afternoon',
    icon:<Sun size={18} color="#2D5016" />,
    sub:'12pm – 5pm'
  },
  {
    value:'ANY',
    label:'Any time',
    icon:<Clock3 size={18} color="#2D5016" />,
    sub:'Flexible'
  },
];

const vehicleLabel = (count: number) => {
  if (count <= 10) {
  return {
    icon:<Truck size={24} color="#2D5016" />,
    label:'Pickup truck',
    size:'PICKUP'
  };
}

if (count <= 30) {
  return {
    icon:<TruckIcon size={24} color="#2D5016" />,
    label:'Medium truck',
    size:'MEDIUM'
  };
}

return {
  icon:<TruckIcon size={24} color="#2D5016" />,
  label:'Large carrier',
  size:'LARGE'
};
};

const injectStyles = () => {
  if (document.getElementById('ap-atr-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-atr-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-atr-input{width:100%;padding:12px 14px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:15px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s,box-shadow .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-atr-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.13);}
    .ap-atr-input.err{border-color:#DC2626!important;}
    .ap-mkt-btn{padding:10px 14px;border:2px solid #D4C9B0;border-radius:9px;
      background:#FFFEF9;cursor:pointer;font-size:13px;font-family:'Georgia',serif;
      transition:all .15s;text-align:left;line-height:1.4;}
    .ap-mkt-btn:hover{border-color:#3B6B1A;background:#F0F7E8;}
    .ap-mkt-btn.sel{border-color:#2D5016;background:#E8F5D0;color:#1B3A0F;font-weight:700;}
    .ap-tw-btn{flex:1;padding:12px 10px;border:2px solid #D4C9B0;border-radius:9px;
      background:#FFFEF9;cursor:pointer;font-family:'Georgia',serif;
      transition:all .15s;text-align:center;}
    .ap-tw-btn:hover{border-color:#3B6B1A;background:#F0F7E8;}
    .ap-tw-btn.sel{border-color:#2D5016;background:#E8F5D0;}
    .ap-submit-btn:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:   {fontFamily:"'Georgia','Times New Roman',serif"},
  card:   {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'32px 36px',animation:'fadeUp .35s ease both',maxWidth:700},
  h2:     {fontSize:22,fontWeight:700,color:'#1B3A0F',margin:'0 0 4px'},
  sub:    {fontSize:13,color:'#7A8C6E',fontStyle:'italic',margin:'0 0 28px'},
  sec:    {marginBottom:24},
  stitle: {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',color:'#5A7A3E',marginBottom:14,paddingBottom:8,borderBottom:'1.5px solid #D4C9B0'},
  two:    {display:'grid',gridTemplateColumns:'1fr 1fr',gap:16},
  fg:     {marginBottom:16},
  lbl:    {display:'block',fontSize:12,fontWeight:600,color:'#2D4A1E',marginBottom:6,textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  ferr:   {fontSize:12,color:'#DC2626',marginTop:4,display:'block'},
  errbox: {background:'#FEF2F2',border:'1px solid #FECACA',borderLeft:'4px solid #DC2626',borderRadius:8,padding:'12px 16px',marginBottom:20,color:'#991B1B',fontSize:14,lineHeight:1.5 as any},
  spin:   {width:16,height:16,border:'2px solid rgba(232,245,208,.3)',borderTop:'2px solid #E8F5D0',borderRadius:'50%',animation:'spin .8s linear infinite',display:'inline-block'},
};

const AddTransportRequest: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { submitting, submitError } = useSelector((s: RootState) => s.transport);

  const [animalCount,   setAnimalCount]   = useState('');
  const [destination,   setDestination]   = useState('');
  const [customDest,    setCustomDest]    = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [timeWindow,    setTimeWindow]    = useState('ANY');
  const [gps,           setGps]           = useState<'idle'|'loading'|'ok'|'error'>('idle');
  const [gpsMsg,        setGpsMsg]        = useState('');
  const [loc,           setLoc]           = useState<{lat:number;lng:number;accuracy:number}|null>(null);
  const [errs,          setErrs]          = useState<Record<string,string>>({});

  useEffect(() => {
    injectStyles();
    dispatch(clearSubmitError());
    getGPS();
  }, []);

  const getGPS = () => {
    if (!navigator.geolocation) {
      setGps('error');
      setGpsMsg('Geolocation is not supported by your browser.');
      return;
    }
    setGps('loading');
    setGpsMsg('');

    // ✅ FIX: enableHighAccuracy:true gives GPS-level precision instead of IP-level
    // maximumAge:0 forces a fresh reading every time
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLoc({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
        setGps('ok');
      },
      err => {
        setGps('error');
        switch (err.code) {
          case 1: setGpsMsg('Location permission denied. Please allow location access and retry.'); break;
          case 2: setGpsMsg('Location unavailable. Using Kajiado centre as fallback.'); break;
          case 3: setGpsMsg('GPS timed out. Using Kajiado centre as fallback.'); break;
          default: setGpsMsg('Could not get GPS. Using Kajiado centre as fallback.');
        }
      },
      {
        enableHighAccuracy: true,   // ✅ use GPS chip, not network/IP
        timeout:            20000,  // wait up to 20 s for accurate fix
        maximumAge:         0,      // always fresh — never use cached position
      }
    );
  };

  const validate = () => {
    const e: Record<string,string> = {};
    const count = parseInt(animalCount);
    if (!animalCount || isNaN(count) || count < 1) e.animalCount = 'Enter a valid number of animals';
    const dest = destination === 'Other' ? customDest : destination;
    if (!dest.trim()) e.destination = 'Please select or enter a destination market';
    if (!preferredDate) e.preferredDate = 'Preferred date is required';
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const destName  = destination === 'Other' ? customDest.trim() : destination;
    const originWKT = loc
      ? `POINT(${loc.lng} ${loc.lat})`
      : 'POINT(36.7820 -1.8500)';  // Kajiado centre fallback

    try {
      await dispatch(addTransportRequest({
        animal_count:          parseInt(animalCount),
        origin:                originWKT,
        destination_name:      destName,
        preferred_date:        preferredDate,
        preferred_time_window: timeWindow,
      })).unwrap();
      navigate('/transport');
    } catch { /* error shown from Redux submitError */ }
  };

  const count = parseInt(animalCount) || 0;
  const vs    = vehicleLabel(count);

  return (
    <div style={S.page}>
      <div style={{ marginBottom:20, fontSize:13, color:'#7A8C6E', }}>
        <Link to="/transport" style={{ color:'#2D5016', textDecoration:'none', fontWeight:600 ,display:'inline-flex',
alignItems:'center',
gap:6,}}>
        <>
  <ArrowLeft size={15} />
  Transport Requests
</>
        </Link>
        {' / New Request'}
      </div>

      <div style={S.card}>
        <h2 style={S.h2}>Request Livestock Transport</h2>
        <p style={S.sub}>
          Your GPS location is used as the pick-up point. Trip cost is
          auto-calculated by the driver based on distance to your chosen market.
        </p>

        {submitError && (
          <div style={S.errbox}><strong>Submission failed</strong><br/>{submitError}</div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          {/* GPS location */}
          <div style={S.sec}>
            <div style={S.stitle}>Your Pick-up Location</div>

            {(gps==='idle'||gps==='loading') && (
              <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px',
                background:'#F5F0E8', borderRadius:9, border:'1.5px solid #D4C9B0',
                fontSize:13, color:'#5A7A3E', fontFamily:"'Georgia',serif" }}>
                <span style={{ ...S.spin, border:'2px solid #D4C9B0', borderTop:'2px solid #2D5016' }}/>
                Getting accurate GPS location… (may take a few seconds)
              </div>
            )}

            {gps==='ok' && loc && (
              <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 18px',
                background:'#DCFCE7', borderRadius:9, border:'1.5px solid #86EFAC' }}>
               <MapPin size={28} color="#166534" />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, color:'#166534', fontSize:14,
                    fontFamily:"'Georgia',serif" }}>
                    Location captured
                  </div>
                  <div style={{ fontSize:12, color:'#16A34A', marginTop:2 }}>
                    {loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}
                  </div>
                 <div style={{display:'flex',alignItems:'center',gap:6}}>
  {loc.accuracy <= 50 ? (
    <Check size={14} color="#16A34A" />
  ) : (
    <AlertTriangle size={14} color="#854D0E" />
  )}

  <span>
    {loc.accuracy <= 50
      ? `High accuracy (±${loc.accuracy} m)`
      : loc.accuracy <= 200
        ? `Moderate accuracy (±${loc.accuracy} m) — move outside for better GPS`
        : `Low accuracy (±${loc.accuracy} m) — try outdoors`}
  </span>
</div>
                </div>
                <button type="button" onClick={getGPS}
                  style={{ padding:'6px 14px', border:'2px solid #86EFAC', borderRadius:8,
                    background:'rgba(255,255,255,.6)', color:'#166634',
                    cursor:'pointer', fontSize:12, fontWeight:600, fontFamily:"'Georgia',serif",display:'flex',
alignItems:'center',
gap:6, }}>
                  <>
  <Radio size={14} />
  Refresh
</>
                </button>
              </div>
            )}

            {gps==='error' && (
              <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 18px',
                background:'#FEF9C3', borderRadius:9, border:'1.5px solid #FDE047' }}>
                <AlertTriangle size={24} color="#854D0E" />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, color:'#854D0E', fontSize:14,
                    fontFamily:"'Georgia',serif" }}>
                    GPS unavailable
                  </div>
                  <div style={{ fontSize:12, color:'#A16207', marginTop:2 }}>
                    {gpsMsg || 'Kajiado centre coordinates will be used as fallback'}
                  </div>
                </div>
                <button type="button" onClick={getGPS}
                  style={{ padding:'6px 14px', border:'2px solid #FDE047', borderRadius:8,
                    background:'rgba(255,255,255,.6)', color:'#854D0E',
                    cursor:'pointer', fontSize:12, fontWeight:600, fontFamily:"'Georgia',serif" }}>
                  Retry GPS
                </button>
              </div>
            )}
          </div>

          {/* Animal count */}
          <div style={S.sec}>
            <div style={S.stitle}>Number of Animals *</div>
            <input
              className={`ap-atr-input${errs.animalCount?' err':''}`}
              type="number" min="1"
              value={animalCount}
              onChange={e=>{ setAnimalCount(e.target.value); setErrs(p=>({...p,animalCount:''})); }}
              placeholder="e.g. 5"
              disabled={submitting}
              style={{ maxWidth:180 }}
            />
            {errs.animalCount && <span style={S.ferr}>{errs.animalCount}</span>}
            {vs && (
              <div style={{ marginTop:10, display:'inline-flex', alignItems:'center', gap:10,
                padding:'10px 16px', background:'#F0F7E8', borderRadius:9,
                border:'1.5px solid #C8D8B0', fontSize:13, fontFamily:"'Georgia',serif" }}>
                <span>{vs.icon}</span>
                <div>
                  <div style={{ fontWeight:700, color:'#2D5016' }}>Suggested: {vs.label}</div>
                  <div style={{ fontSize:11, color:'#5A7A3E' }}>
                    {count<=10?'Up to 10 animals':count<=30?'10–30 animals':'30+ animals'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Destination */}
          <div style={S.sec}>
            <div style={S.stitle}>Destination Market *</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:12 }}>
              {MARKETS.map(m=>(
                <button key={m} type="button"
                  className={`ap-mkt-btn${destination===m?' sel':''}`}
                  onClick={()=>{ setDestination(m); setErrs(p=>({...p,destination:''})); }}
                  disabled={submitting}>
                  <div style={{display:'flex',alignItems:'center',gap:6}}>
  <Warehouse size={14} />
  {m}
</div>
                </button>
              ))}
            </div>
            {destination==='Other' && (
              <div style={S.fg}>
                <label style={S.lbl}>Enter destination name</label>
                <input className={`ap-atr-input${errs.destination?' err':''}`}
                  value={customDest}
                  onChange={e=>{ setCustomDest(e.target.value); setErrs(p=>({...p,destination:''})); }}
                  placeholder="e.g. Magadi Abattoir"
                  disabled={submitting} />
              </div>
            )}
            {errs.destination && <span style={S.ferr}>{errs.destination}</span>}
          </div>

          {/* Date + time */}
          <div style={S.sec}>
            <div style={S.stitle}>Trip Details</div>
            <div style={S.two}>
              <div style={S.fg}>
                <label style={S.lbl}>Preferred Date *</label>
                <input
                  className={`ap-atr-input${errs.preferredDate?' err':''}`}
                  type="date"
                  value={preferredDate}
                  onChange={e=>{ setPreferredDate(e.target.value); setErrs(p=>({...p,preferredDate:''})); }}
                  min={new Date().toISOString().slice(0,10)}
                  disabled={submitting}
                />
                {errs.preferredDate && <span style={S.ferr}>{errs.preferredDate}</span>}
              </div>
              <div style={S.fg}>
                <label style={S.lbl}>Preferred Time</label>
                <div style={{ display:'flex', gap:8 }}>
                  {TIME_WINDOWS.map(tw=>(
                    <button key={tw.value} type="button"
                      className={`ap-tw-btn${timeWindow===tw.value?' sel':''}`}
                      onClick={()=>setTimeWindow(tw.value)}
                      disabled={submitting}>
                      <div style={{
  display:'flex',
  alignItems:'center',
  justifyContent:'center',
  gap:6,
  fontSize:14,
  fontWeight:700,
  color:timeWindow===tw.value?'#1B3A0F':'#5A7A3E'
}}>
  {tw.icon}
  {tw.label}
</div>
                      <div style={{ fontSize:10, color:'#9AA88A', marginTop:2 }}>{tw.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Pricing info */}
          <div style={{ background:'#F0F7E8', border:'1.5px solid #C8D8B0',
            borderRadius:10, padding:'12px 16px', marginBottom:20,
            display:'flex', alignItems:'flex-start', gap:10 }}>
            <Coins size={18} color="#2D5016" />
            <div style={{ fontSize:13, color:'#2D5016', lineHeight:1.6, fontFamily:"'Georgia',serif" }}>
              The trip cost is calculated automatically when a driver accepts your request.
              Price is based on <strong>KES 15 per km × number of animals</strong>.
              You will see the exact amount before paying.
            </div>
          </div>

          <div style={{ display:'flex', gap:12 }}>
            <button type="submit" className="ap-submit-btn" disabled={submitting}
              style={{ flex:1, padding:'13px',
                background:'linear-gradient(135deg,#2D5016 0%,#3B6B1A 100%)',
                color:'#E8F5D0', border:'none', borderRadius:10, fontSize:15, fontWeight:700,
                cursor:submitting?'not-allowed':'pointer', opacity:submitting?0.7:1,
                display:'flex', alignItems:'center', justifyContent:'center', gap:10,
                transition:'opacity .2s,transform .15s', fontFamily:"'Georgia',serif" }}>
              {submitting ? (
  <>
    <span style={S.spin}/>
    Submitting…
  </>
) : (
  <>
    <TruckIcon size={18} />
    Submit Request
  </>
)}
            </button>
            <button type="button" onClick={()=>navigate('/transport')} disabled={submitting}
              style={{ padding:'13px 22px', background:'#F5F0E8', color:'#5A7A3E',
                border:'2px solid #D4C9B0', borderRadius:10, fontSize:14, fontWeight:600,
                cursor:'pointer', fontFamily:"'Georgia',serif" }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTransportRequest;