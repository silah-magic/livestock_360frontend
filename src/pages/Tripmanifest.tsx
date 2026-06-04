import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store';
import api from '../services/api';

interface TransportRequest {
  id: number;
  animal_count: number;
  destination_name: string;
  preferred_date: string;
  status: string;
  trip_cost?: number;
  payment_status?: string;
  mpesa_receipt?: string;
  requester_name?: string;
  requester_phone?: string;
  created_at?: string;
  vehicle_size_preference?: string;
}

const STATUS_META: Record<string,{label:string;color:string;bg:string;border:string;icon:string}> = {
  PENDING:    {label:'Pending',    color:'#854D0E', bg:'#FEF9C3', border:'#FDE047', icon:'⏳'},
  ASSIGNED:   {label:'Assigned',   color:'#166534', bg:'#DCFCE7', border:'#86EFAC', icon:'🚛'},
  IN_TRANSIT: {label:'In Transit', color:'#7C3AED', bg:'#EDE9FE', border:'#C4B5FD', icon:'🛣️'},
  COMPLETED:  {label:'Completed',  color:'#5A7A3E', bg:'#F0F7E8', border:'#C8D8B0', icon:'✅'},
  CANCELLED:  {label:'Cancelled',  color:'#6B7280', bg:'#F3F4F6', border:'#D1D5DB', icon:'✕'},
};

const injectStyles = () => {
  if (document.getElementById('ap-manifest-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-manifest-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .ap-manifest-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:18px 20px;animation:fadeUp .3s ease both;transition:box-shadow .15s;}
    .ap-manifest-card:hover{box-shadow:0 3px 14px rgba(45,80,22,.09);}
    .ap-tab-btn{padding:7px 16px;border:2px solid #D4C9B0;border-radius:8px;
      background:#FFFEF9;cursor:pointer;font-size:13px;font-family:'Georgia',serif;
      font-weight:600;transition:all .15s;}
    .ap-tab-btn.active{border-color:#8B4513;background:#FDEBD0;color:#7D4600;}
  `;
  document.head.appendChild(s);
};

const TripManifest: React.FC = () => {
  const userType = useSelector((s: RootState) => s.auth.user_type);
  const [requests,  setRequests]  = useState<TransportRequest[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState<'ALL'|'ACTIVE'|'COMPLETED'>('ALL');

  useEffect(() => {
    injectStyles();
    if (userType === 'TRANSPORTER') loadTrips();
  }, [userType]);

  const loadTrips = async () => {
    setLoading(true);
    try {
      const r = await api.get('/transport-requests/');
      // Only show requests this transporter accepted
      const mine = r.data.filter((req: TransportRequest) =>
        ['ASSIGNED','IN_TRANSIT','COMPLETED'].includes(req.status)
      );
      setRequests(mine);
    } finally { setLoading(false); }
  };

  const filtered = filter === 'ALL' ? requests :
    filter === 'ACTIVE'
      ? requests.filter(r => r.status === 'ASSIGNED' || r.status === 'IN_TRANSIT')
      : requests.filter(r => r.status === 'COMPLETED');

  const totalAnimals  = requests.reduce((s, r) => s + r.animal_count, 0);
  const totalEarnings = requests
    .filter(r => r.status === 'COMPLETED' && r.payment_status === 'PAID')
    .reduce((s, r) => s + Number(r.trip_cost || 0), 0);
  const completedTrips = requests.filter(r => r.status === 'COMPLETED').length;
  const activeTrips    = requests.filter(r =>
    r.status === 'ASSIGNED' || r.status === 'IN_TRANSIT'
  ).length;

  if (userType !== 'TRANSPORTER') {
    return (
      <div style={{ fontFamily:"'Georgia',serif", textAlign:'center',
        padding:'60px 20px', color:'#7A8C6E', fontStyle:'italic' }}>
        This page is only for transporters.
      </div>
    );
  }

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
          My Trips
          <span style={{ marginLeft:10, fontSize:14, fontWeight:700,
            background:'#FDEBD0', color:'#7D4600',
            padding:'2px 12px', borderRadius:20, border:'1px solid #F5CBA7',
            verticalAlign:'middle' }}>
            {requests.length} total trips
          </span>
        </h2>
        <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
          All transport requests you have accepted — your complete trip history
        </p>
      </div>

      {/* Summary cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',
        gap:12, marginBottom:28 }}>
        {[
          {icon:'🚛', label:'Total Trips',      val:requests.length, color:'#8B4513'},
          {icon:'🔄', label:'Active',            val:activeTrips,     color:'#166634'},
          {icon:'✅', label:'Completed',         val:completedTrips,  color:'#5A7A3E'},
          {icon:'🐄', label:'Animals Moved',     val:totalAnimals,    color:'#2D5016'},
          {icon:'💰', label:'Total Earned (KES)',
           val:totalEarnings>0 ? totalEarnings.toLocaleString() : '—',
           color:'#7D4600'},
        ].map(p=>(
          <div key={p.label} style={{ background:'#FFFEF9', border:'1.5px solid #E8E0D0',
            borderRadius:10, padding:'14px 16px', fontFamily:"'Georgia',serif" }}>
            <div style={{ fontSize:22, marginBottom:6 }}>{p.icon}</div>
            <div style={{ fontSize:20, fontWeight:700, color:p.color, lineHeight:1 }}>
              {p.val}
            </div>
            <div style={{ fontSize:11, color:'#7A8C6E', marginTop:2 }}>{p.label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div style={{ display:'flex', gap:10, marginBottom:20 }}>
        {(['ALL','ACTIVE','COMPLETED'] as const).map(f=>(
          <button key={f} className={`ap-tab-btn${filter===f?' active':''}`}
            onClick={()=>setFilter(f)}>
            {f==='ALL'?`All (${requests.length})`:
             f==='ACTIVE'?`🔄 Active (${activeTrips})`:
             `✅ Completed (${completedTrips})`}
          </button>
        ))}
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
        <span style={{ fontSize:11, fontWeight:700, color:'#8B4513',
          textTransform:'uppercase', letterSpacing:'1.5px' }}>
          Trip Manifest
        </span>
        <div style={{ flex:1, height:1.5, background:'#D4C9B0', borderRadius:2 }} />
      </div>

      {loading && [1,2,3].map(i=>(
        <div key={i} style={{height:80,background:'#E8E0D0',borderRadius:12,marginBottom:10,opacity:1-i*.2}}/>
      ))}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign:'center', padding:'60px 20px', background:'#FFFEF9',
          borderRadius:16, border:'2px dashed #D4C9B0' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🚛</div>
          <div style={{ fontSize:16, color:'#7A8C6E', fontStyle:'italic' }}>
            {filter==='ALL' ? 'No trips accepted yet' :
             filter==='ACTIVE' ? 'No active trips' : 'No completed trips'}
          </div>
          {filter==='ALL' && (
            <div style={{ fontSize:13, color:'#9AA88A', marginTop:8 }}>
              Accept transport requests to start building your trip history
            </div>
          )}
        </div>
      )}

      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {filtered.map((req, i) => {
          const sm = STATUS_META[req.status] ?? STATUS_META.ASSIGNED;
          const vs = req.vehicle_size_preference;
          const vsLabel = vs==='LARGE'?'🚛 Large':vs==='MEDIUM'?'🚐 Medium':'🛻 Pickup';

          return (
            <div key={req.id} className="ap-manifest-card"
              style={{ animationDelay:`${i*.04}s`, borderLeft:`4px solid ${sm.border}` }}>

              <div style={{ display:'flex', alignItems:'flex-start',
                justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:14 }}>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:44, height:44, borderRadius:10, background:sm.bg,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:22, flexShrink:0 }}>
                    {sm.icon}
                  </div>
                  <div>
                    <div style={{ fontSize:15, fontWeight:700, color:'#1B3A0F' }}>
                      Trip #{req.id} · {req.animal_count} animals
                    </div>
                    <div style={{ fontSize:13, color:'#8B4513', marginTop:2 }}>
                      → {req.destination_name || '—'}
                    </div>
                  </div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                  <span style={{ fontSize:12, fontWeight:700, padding:'3px 12px',
                    borderRadius:20, background:sm.bg, color:sm.color,
                    border:`1px solid ${sm.border}` }}>
                    {sm.icon} {sm.label}
                  </span>
                  {vs && (
                    <span style={{ fontSize:11, padding:'3px 10px', borderRadius:12,
                      background:'#F5F0E8', color:'#7A6A5A', border:'1px solid #D4C9B0' }}>
                      {vsLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Details */}
              <div style={{ display:'grid',
                gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',
                gap:'8px 20px', marginBottom: req.trip_cost ? 14 : 0 }}>
                {[
                  ['👤','Pastoralist', req.requester_name||'—'],
                  ['📞','Phone',       req.requester_phone||'—'],
                  ['📅','Date',        req.preferred_date||'—'],
                ].map(([icon,label,val])=>(
                  <div key={label as string}>
                    <div style={{ fontSize:10, fontWeight:700,
                      textTransform:'uppercase', letterSpacing:'1px',
                      color:'#9AA88A', marginBottom:2 }}>
                      {icon} {label}
                    </div>
                    <div style={{ fontSize:13, color:'#1B3A0F', fontWeight:600 }}>{val}</div>
                  </div>
                ))}
              </div>

              {/* Earnings row */}
              {req.trip_cost && (
                <div style={{ display:'flex', alignItems:'center',
                  justifyContent:'space-between', flexWrap:'wrap', gap:8,
                  background:'#F5F0E8', borderRadius:9, padding:'10px 14px' }}>
                  <div>
                    <div style={{ fontSize:12, color:'#8B4513', fontWeight:700,
                      textTransform:'uppercase', letterSpacing:'1px', marginBottom:2 }}>
                      Trip Earnings
                    </div>
                    <div style={{ fontSize:18, fontWeight:700, color:'#7D4600' }}>
                      KES {Number(req.trip_cost).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    {req.payment_status === 'PAID' ? (
                      <div style={{ fontSize:13, color:'#166534', fontWeight:700 }}>
                        ✅ Paid · {req.mpesa_receipt || ''}
                      </div>
                    ) : req.status === 'COMPLETED' ? (
                      <span style={{ fontSize:12, color:'#854D0E', background:'#FEF9C3',
                        padding:'4px 12px', borderRadius:10, border:'1px solid #FDE047',
                        fontWeight:600 }}>
                        ⏳ Awaiting payment
                      </span>
                    ) : (
                      <span style={{ fontSize:12, color:'#5A7A3E' }}>
                        Payable on completion
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TripManifest;