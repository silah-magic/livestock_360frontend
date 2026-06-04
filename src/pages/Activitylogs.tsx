import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store';
import api from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
interface LogEntry {
  id: number;
  username: string;
  user_email: string;
  role: string;
  role_label: string;
  action: string;
  method: string;
  endpoint: string;
  status_code: number;
  ip_address: string;
  timestamp: string;
  timestamp_local: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const ROLE_META: Record<string,{color:string;bg:string;border:string;icon:string}> = {
  PASTORALIST: {color:'#2D5016', bg:'#E8F5D0', border:'#C8D8B0', icon:'🐄'},
  VET:         {color:'#1A5276', bg:'#D6EAF8', border:'#93C5FD', icon:'💉'},
  TRANSPORTER: {color:'#7D4600', bg:'#FDEBD0', border:'#F5CBA7', icon:'🚛'},
  BUYER:       {color:'#5C3317', bg:'#F5E6D3', border:'#DEB887', icon:'🛒'},
  ADMIN:       {color:'#1A1A1A', bg:'#F3F4F6', border:'#D1D5DB', icon:'⚙️'},
};
const METHOD_META: Record<string,{color:string;bg:string}> = {
  GET:    {color:'#166534', bg:'#DCFCE7'},
  POST:   {color:'#1A5276', bg:'#D6EAF8'},
  PATCH:  {color:'#854D0E', bg:'#FEF9C3'},
  PUT:    {color:'#854D0E', bg:'#FEF9C3'},
  DELETE: {color:'#991B1B', bg:'#FEE2E2'},
};
const STATUS_COLOR = (code: number) => {
  if (code < 300) return '#166534';
  if (code < 400) return '#854D0E';
  return '#991B1B';
};

const injectStyles = () => {
  if (document.getElementById('ap-log-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-log-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-log-row{background:#FFFEF9;border-bottom:1px solid #F0EDE6;
      padding:12px 16px;transition:background .12s;animation:fadeUp .2s ease both;}
    .ap-log-row:hover{background:#F5F0E8;}
    .ap-log-input{padding:9px 13px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:13px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s;font-family:'Georgia',serif;}
    .ap-log-input:focus{border-color:#2D5016;box-shadow:0 0 0 3px rgba(45,80,22,.1);}
    .ap-log-input select{appearance:none;}
    .ap-filter-btn{padding:7px 14px;border:2px solid #D4C9B0;border-radius:8px;
      background:#FFFEF9;cursor:pointer;font-size:12px;font-family:'Georgia',serif;
      font-weight:600;transition:all .15s;white-space:nowrap;}
    .ap-filter-btn.active{border-color:#2D5016;background:#E8F5D0;color:#1B3A0F;}
    .ap-filter-btn:hover:not(.active){border-color:#3B6B1A;background:#F0F7E8;}
  `;
  document.head.appendChild(s);
};

// ─── Component ────────────────────────────────────────────────────────────────
const ActivityLogs: React.FC = () => {
  const userType = useSelector((s: RootState) => s.auth.user_type);
  const isAdmin  = userType === 'ADMIN';

  const [logs,       setLogs]       = useState<LogEntry[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [autoRef,    setAutoRef]    = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Filters
  const [search,    setSearch]    = useState('');
  const [roleFilter,setRoleFilter]= useState('');
  const [methodF,   setMethodF]   = useState('');
  const [dateFrom,  setDateFrom]  = useState('');
  const [dateTo,    setDateTo]    = useState('');

  const intervalRef = useRef<NodeJS.Timeout|null>(null);

  useEffect(() => { injectStyles(); loadLogs(); }, []);

  // Auto-refresh every 15s when enabled
  useEffect(() => {
    if (autoRef) {
      intervalRef.current = setInterval(() => loadLogs(true), 15000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [autoRef, roleFilter, methodF, dateFrom, dateTo, search]);

  const loadLogs = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.append('role',      roleFilter);
      if (methodF)    params.append('method',    methodF);
      if (dateFrom)   params.append('date_from', dateFrom);
      if (dateTo)     params.append('date_to',   dateTo);
      if (search)     params.append('search',    search);
      const url = `/activity-logs/${params.toString() ? '?' + params.toString() : ''}`;
      const r = await api.get(url);
      setLogs(r.data);
      setLastUpdate(new Date());
    } catch { /* silent fail */ }
    finally { if (!silent) setLoading(false); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const clearFilters = () => {
    setSearch(''); setRoleFilter(''); setMethodF('');
    setDateFrom(''); setDateTo('');
    setTimeout(() => loadLogs(), 0);
  };

  const totalToday = logs.filter(l => {
    const d = new Date(l.timestamp);
    const n = new Date();
    return d.toDateString() === n.toDateString();
  }).length;

  const uniqueUsers = new Set(logs.map(l => l.username)).size;

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
        flexWrap:'wrap', gap:12, marginBottom:24 }}>
        <div>
          <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
            Activity Logs
            <span style={{ marginLeft:10, fontSize:14, fontWeight:700,
              background:'#E8F5D0', color:'#2D5016',
              padding:'2px 12px', borderRadius:20, border:'1px solid #C8D8B0',
              verticalAlign:'middle' }}>
              {logs.length} records
            </span>
          </h2>
          <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
            {isAdmin
              ? 'Full audit trail — every action by every user, timestamped'
              : 'Your complete activity history on AgriPulse'}
          </p>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
          {/* Auto-refresh toggle */}
          <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer',
            fontSize:13, color:'#5A7A3E', fontFamily:"'Georgia',serif" }}>
            <div onClick={() => setAutoRef(!autoRef)}
              style={{ width:36, height:20, borderRadius:12,
                background: autoRef ? '#2D5016' : '#D4C9B0',
                position:'relative', cursor:'pointer', transition:'background .2s',
                flexShrink:0 }}>
              <div style={{ width:16, height:16, borderRadius:'50%', background:'#fff',
                position:'absolute', top:2,
                left: autoRef ? 18 : 2,
                transition:'left .2s',
                boxShadow:'0 1px 3px rgba(0,0,0,.2)' }} />
            </div>
            Live refresh
          </label>
          <button onClick={() => loadLogs()}
            style={{ display:'inline-flex', alignItems:'center', gap:6,
              padding:'8px 16px', background:'#F5F0E8',
              border:'2px solid #D4C9B0', borderRadius:9,
              cursor:'pointer', fontSize:13, fontWeight:600,
              fontFamily:"'Georgia',serif", color:'#2D5016' }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stat pills */}
      <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap' }}>
        {[
          {icon:'📋', label:'Total Loaded',  val:logs.length,    color:'#2D5016'},
          {icon:'📅', label:'Today',          val:totalToday,     color:'#1A5276'},
          ...(isAdmin ? [
            {icon:'👥', label:'Unique Users', val:uniqueUsers,    color:'#7D4600'},
          ] : []),
          {icon:'🕐', label:'Last updated',
           val:lastUpdate.toLocaleTimeString('en-KE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),
           color:'#5A7A3E'},
        ].map(p=>(
          <div key={p.label} style={{ display:'flex', alignItems:'center', gap:10,
            padding:'10px 16px', borderRadius:10,
            border:'1.5px solid #E8E0D0', background:'#FFFEF9',
            fontFamily:"'Georgia',serif" }}>
            <span style={{ fontSize:18 }}>{p.icon}</span>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:p.color, lineHeight:1 }}>
                {p.val}
              </div>
              <div style={{ fontSize:11, color:'#7A8C6E' }}>{p.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background:'#F5F0E8', borderRadius:12, padding:'16px 20px',
        marginBottom:20, border:'1.5px solid #D4C9B0' }}>
        <form onSubmit={handleSearch}>
          <div style={{ display:'grid',
            gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',
            gap:10, marginBottom:12 }}>

            <input className="ap-log-input" placeholder="🔍 Search actions…"
              value={search} onChange={e=>setSearch(e.target.value)}
              style={{ gridColumn:'span 2' }} />

            {isAdmin && (
              <select className="ap-log-input" value={roleFilter}
                onChange={e=>setRoleFilter(e.target.value)}>
                <option value="">All roles</option>
                <option value="PASTORALIST">🐄 Pastoralist</option>
                <option value="VET">💉 Vet</option>
                <option value="TRANSPORTER">🚛 Transporter</option>
                <option value="BUYER">🛒 Buyer</option>
                <option value="ADMIN">⚙️ Admin</option>
              </select>
            )}

            <select className="ap-log-input" value={methodF}
              onChange={e=>setMethodF(e.target.value)}>
              <option value="">All methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
            </select>

            <div>
              <input className="ap-log-input" type="date" value={dateFrom}
                onChange={e=>setDateFrom(e.target.value)}
                title="From date" style={{ width:'100%', boxSizing:'border-box' }} />
            </div>
            <div>
              <input className="ap-log-input" type="date" value={dateTo}
                onChange={e=>setDateTo(e.target.value)}
                title="To date" style={{ width:'100%', boxSizing:'border-box' }} />
            </div>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button type="submit"
              style={{ padding:'8px 20px',
                background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                color:'#E8F5D0', border:'none', borderRadius:8,
                cursor:'pointer', fontSize:13, fontWeight:700,
                fontFamily:"'Georgia',serif" }}>
              🔍 Apply Filters
            </button>
            <button type="button" onClick={clearFilters}
              style={{ padding:'8px 16px', background:'#FFFEF9',
                border:'2px solid #D4C9B0', borderRadius:8,
                cursor:'pointer', fontSize:13, fontWeight:600,
                fontFamily:"'Georgia',serif", color:'#5A7A3E' }}>
              ✕ Clear
            </button>
          </div>
        </form>
      </div>

      {/* Method quick-filters */}
      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
        <span style={{ fontSize:11, fontWeight:700, color:'#9AA88A',
          textTransform:'uppercase', letterSpacing:'1px',
          alignSelf:'center', marginRight:4 }}>
          Quick filter:
        </span>
        {['', 'GET', 'POST', 'PATCH', 'DELETE'].map(m => (
          <button key={m} className={`ap-filter-btn${methodF===m?' active':''}`}
            onClick={() => { setMethodF(m); setTimeout(()=>loadLogs(),0); }}>
            {m || 'All'}
          </button>
        ))}
      </div>

      {/* Log table */}
      <div style={{ background:'#FFFEF9', border:'1.5px solid #E8E0D0',
        borderRadius:12, overflow:'hidden' }}>

        {/* Table header */}
        <div style={{ display:'grid',
          gridTemplateColumns: isAdmin
            ? '140px 100px 1fr 70px 70px 90px'
            : '160px 1fr 70px 70px 90px',
          background:'#1B3A0F', padding:'10px 16px', gap:12 }}>
          {isAdmin && (
            <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
              letterSpacing:'1px', color:'rgba(232,245,208,.7)' }}>
              User
            </div>
          )}
          <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
            letterSpacing:'1px', color:'rgba(232,245,208,.7)' }}>
            {isAdmin ? 'Role' : 'Time'}
          </div>
          <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
            letterSpacing:'1px', color:'rgba(232,245,208,.7)' }}>
            Action
          </div>
          <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
            letterSpacing:'1px', color:'rgba(232,245,208,.7)', textAlign:'center' }}>
            Method
          </div>
          <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
            letterSpacing:'1px', color:'rgba(232,245,208,.7)', textAlign:'center' }}>
            Status
          </div>
          <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase',
            letterSpacing:'1px', color:'rgba(232,245,208,.7)', textAlign:'right' }}>
            Time (EAT)
          </div>
        </div>

        {loading && [1,2,3,4,5].map(i=>(
          <div key={i} style={{ height:44, background:'#F5F0E8',
            borderBottom:'1px solid #E8E0D0', opacity:1-i*.15 }} />
        ))}

        {!loading && logs.length === 0 && (
          <div style={{ textAlign:'center', padding:'48px 20px', color:'#9AA88A',
            fontStyle:'italic' }}>
            No activity logs found
          </div>
        )}

        {!loading && logs.map((log, i) => {
          const rm = ROLE_META[log.role]   ?? ROLE_META.ADMIN;
          const mm = METHOD_META[log.method] ?? METHOD_META.GET;
          const ts = new Date(log.timestamp);
          const timeStr = ts.toLocaleTimeString('en-KE',
            {hour:'2-digit', minute:'2-digit', second:'2-digit'});
          const dateStr = ts.toLocaleDateString('en-KE',
            {day:'numeric', month:'short'});
          const isToday = ts.toDateString() === new Date().toDateString();
          const isErr   = log.status_code >= 400;

          return (
            <div key={log.id} className="ap-log-row"
              style={{ display:'grid',
                gridTemplateColumns: isAdmin
                  ? '140px 100px 1fr 70px 70px 90px'
                  : '160px 1fr 70px 70px 90px',
                gap:12, animationDelay:`${Math.min(i,.3)*0.03}s`,
                borderLeft: isErr ? '3px solid #FCA5A5' : '3px solid transparent',
              }}>

              {/* Admin: username */}
              {isAdmin && (
                <div style={{ display:'flex', flexDirection:'column',
                  justifyContent:'center', overflow:'hidden' }}>
                  <div style={{ fontSize:13, fontWeight:700, color:'#1B3A0F',
                    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {log.username}
                  </div>
                  {log.ip_address && (
                    <div style={{ fontSize:10, color:'#BBBBBB', marginTop:1 }}>
                      {log.ip_address}
                    </div>
                  )}
                </div>
              )}

              {/* Role badge OR time (non-admin) */}
              <div style={{ display:'flex', alignItems:'center' }}>
                {isAdmin ? (
                  <span style={{ fontSize:11, fontWeight:700,
                    padding:'2px 9px', borderRadius:10,
                    background:rm.bg, color:rm.color,
                    border:`1px solid ${rm.border}`,
                    whiteSpace:'nowrap' }}>
                    {rm.icon} {log.role_label}
                  </span>
                ) : (
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:'#1B3A0F' }}>
                      {isToday ? timeStr : `${dateStr} ${timeStr}`}
                    </div>
                  </div>
                )}
              </div>

              {/* Action */}
              <div style={{ display:'flex', alignItems:'center',
                fontSize:13, color: isErr ? '#991B1B' : '#2D4A1E',
                overflow:'hidden' }}>
                <span style={{ overflow:'hidden', textOverflow:'ellipsis',
                  whiteSpace:'nowrap' }}>
                  {isErr && '⚠️ '}{log.action}
                </span>
              </div>

              {/* Method */}
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span style={{ fontSize:10, fontWeight:700,
                  padding:'2px 7px', borderRadius:7,
                  background:mm.bg, color:mm.color,
                  fontFamily:'monospace', border:`1px solid ${mm.color}33` }}>
                  {log.method}
                </span>
              </div>

              {/* Status code */}
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span style={{ fontSize:12, fontWeight:700,
                  color: STATUS_COLOR(log.status_code) }}>
                  {log.status_code}
                </span>
              </div>

              {/* Timestamp (admin shows full date+time, non-admin shows date only) */}
              <div style={{ display:'flex', flexDirection:'column',
                alignItems:'flex-end', justifyContent:'center' }}>
                {isAdmin ? (
                  <>
                    <div style={{ fontSize:12, fontWeight:600, color:'#1B3A0F' }}>
                      {isToday ? `Today ${timeStr}` : `${dateStr}`}
                    </div>
                    {!isToday && (
                      <div style={{ fontSize:10, color:'#9AA88A' }}>{timeStr}</div>
                    )}
                  </>
                ) : (
                  <div style={{ fontSize:12, fontWeight:600, color:'#1B3A0F' }}>
                    {isToday ? `Today ${timeStr}` : `${dateStr} ${timeStr}`}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Load cap notice */}
      {logs.length >= 500 && (
        <div style={{ marginTop:12, fontSize:12, color:'#9AA88A',
          textAlign:'center', fontStyle:'italic' }}>
          Showing latest 500 records. Use date filters to narrow the range.
        </div>
      )}
    </div>
  );
};

export default ActivityLogs;