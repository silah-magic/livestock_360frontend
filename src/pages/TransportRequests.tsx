import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import {
  fetchTransportRequests,
  acceptTransportRequest,
  markTransportComplete,
  updateDriverLocation,
} from '../features/transport/transportSlice';
import api from '../services/api';
import {
  Clock, Users, Truck, Route, CheckCircle2, XCircle,
  MapPin, Phone, Calendar, Navigation, Loader2,
  CreditCard, AlertCircle, PackageCheck, Map
} from 'lucide-react';

const STATUS_META: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  PENDING:    { label: 'Pending',    color: '#854D0E', bg: '#FEF9C3', border: '#FDE047', icon: <Clock size={18} /> },
  POOLED:     { label: 'Pooled',     color: '#1E40AF', bg: '#DBEAFE', border: '#93C5FD', icon: <Users size={18} /> },
  ASSIGNED:   { label: 'Assigned',   color: '#166534', bg: '#DCFCE7', border: '#86EFAC', icon: <Truck size={18} /> },
  IN_TRANSIT: { label: 'In Transit', color: '#7C3AED', bg: '#EDE9FE', border: '#C4B5FD', icon: <Route size={18} /> },
  COMPLETED:  { label: 'Completed',  color: '#5A7A3E', bg: '#F0F7E8', border: '#C8D8B0', icon: <CheckCircle2 size={18} /> },
  CANCELLED:  { label: 'Cancelled',  color: '#6B7280', bg: '#F3F4F6', border: '#D1D5DB', icon: <XCircle size={18} /> },
};

const injectStyles = () => {
  if (document.getElementById('ap-tr-list-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-tr-list-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
    .ap-tr-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:20px 22px;animation:fadeUp .3s ease both;transition:box-shadow .18s,transform .18s;}
    .ap-tr-card:hover{box-shadow:0 4px 18px rgba(45,80,22,.1);transform:translateY(-1px);}
    .ap-action-btn:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
    .live-dot{width:10px;height:10px;border-radius:50%;background:#16A34A;
      animation:pulse 1.5s infinite;display:inline-block;}
  `;
  document.head.appendChild(s);
};

interface DriverLocation {
  lat: number; lng: number;
  driver_name?: string; driver_phone?: string; vehicle_registration?: string;
}

const spinStyle: React.CSSProperties = {
  animation: 'spin .8s linear infinite',
  display: 'inline-block',
};

const TransportRequests: React.FC = () => {
  const dispatch      = useDispatch<AppDispatch>();
  const { requests, loading, error, accepting, completing } = useSelector((s: RootState) => s.transport);
  const userType      = useSelector((s: RootState) => s.auth.user_type);
  const isTransporter = userType === 'TRANSPORTER';
  const isPastoralist = userType === 'PASTORALIST';

  const [poolingDetails, setPoolingDetails] = useState<Record<number, any>>({});
  const [tripDetails,    setTripDetails]    = useState<Record<number, any>>({});
  const [driverLocs,     setDriverLocs]     = useState<Record<number, DriverLocation>>({});
  const [paying,         setPaying]         = useState<number | null>(null);
  const [payResult,      setPayResult]      = useState<Record<number, string>>({});
  const [acceptErr,      setAcceptErr]      = useState<Record<number, string>>({});
  const [completeErr,    setCompleteErr]    = useState<Record<number, string>>({});
  const locationRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isTransporter) return;
    const active = requests.filter(r => r.status === 'ASSIGNED' || r.status === 'IN_TRANSIT');
    if (!active.length) return;
    const share = () => {
      navigator.geolocation?.getCurrentPosition(pos => {
        active.forEach(req => dispatch(updateDriverLocation({
          requestId: req.id, lat: pos.coords.latitude, lng: pos.coords.longitude,
        })));
      }, undefined, { enableHighAccuracy: true, timeout: 10000 });
    };
    share();
    locationRef.current = setInterval(share, 15000);
    return () => { if (locationRef.current) clearInterval(locationRef.current); };
  }, [requests, isTransporter, dispatch]);

  useEffect(() => {
    if (!isPastoralist) return;
    const active = requests.filter(r => r.status === 'ASSIGNED' || r.status === 'IN_TRANSIT');
    if (!active.length) return;
    const poll = async () => {
      for (const req of active) {
        try {
          const r = await api.get(`/transport-requests/${req.id}/driver-location/`);
          setDriverLocs(p => ({ ...p, [req.id]: r.data }));
        } catch { }
      }
    };
    poll();
    const interval = setInterval(poll, 15000);
    return () => clearInterval(interval);
  }, [requests, isPastoralist]);

  useEffect(() => { injectStyles(); dispatch(fetchTransportRequests()); }, [dispatch]);

  useEffect(() => {
    const fetchDetails = async () => {
      const pg: Record<number, any> = {};
      const tr: Record<number, any> = {};
      for (const req of requests) {
        if (req.pooling_group && !poolingDetails[req.id]) {
          try {
            const pgR = await api.get(`/pooling-groups/${req.pooling_group}/`);
            pg[req.id] = pgR.data;
            if (pgR.data.trip && !tripDetails[req.id]) {
              const trR = await api.get(`/trips/${pgR.data.trip}/`);
              tr[req.id] = trR.data;
            }
          } catch { }
        }
      }
      if (Object.keys(pg).length) setPoolingDetails(p => ({ ...p, ...pg }));
      if (Object.keys(tr).length) setTripDetails(p => ({ ...p, ...tr }));
    };
    if (requests.length) fetchDetails();
  }, [requests]);

  const handleAccept = async (reqId: number) => {
    setAcceptErr(p => ({ ...p, [reqId]: '' }));
    try { await dispatch(acceptTransportRequest(reqId)).unwrap(); }
    catch (err: any) { setAcceptErr(p => ({ ...p, [reqId]: typeof err === 'string' ? err : 'Could not accept request' })); }
  };

  const handleMarkComplete = async (reqId: number) => {
    setCompleteErr(p => ({ ...p, [reqId]: '' }));
    try { await dispatch(markTransportComplete(reqId)).unwrap(); }
    catch (err: any) { setCompleteErr(p => ({ ...p, [reqId]: typeof err === 'string' ? err : 'Could not mark as complete' })); }
  };

  const handlePayment = async (reqId: number) => {
    setPaying(reqId);
    try {
      await api.post(`/transport-requests/${reqId}/initiate-payment/`);
      setPayResult(p => ({ ...p, [reqId]: 'STK push sent. Enter your M-Pesa PIN.' }));
    } catch {
      setPayResult(p => ({ ...p, [reqId]: 'Payment failed. Try again.' }));
    } finally { setPaying(null); }
  };

  const pending   = requests.filter(r => r.status === 'PENDING').length;
  const assigned  = requests.filter(r => r.status === 'ASSIGNED' || r.status === 'IN_TRANSIT').length;
  const completed = requests.filter(r => r.status === 'COMPLETED').length;

  const btnBase: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 8, padding: '11px 22px',
    border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14,
    fontWeight: 700, fontFamily: "'Georgia',serif", transition: 'opacity .2s,transform .15s',
  };

  return (
    <div style={{ fontFamily: "'Georgia','Times New Roman',serif" }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 700, color: '#1B3A0F' }}>
            {isTransporter ? 'Available Transport Requests' : 'My Transport Requests'}
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 700, background: '#E8F5D0', color: '#2D5016', padding: '2px 12px', borderRadius: 20, border: '1px solid #C8D8B0', verticalAlign: 'middle' }}>
              {requests.length} total
            </span>
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#7A8C6E', fontStyle: 'italic' }}>
            {isTransporter ? 'Accept requests — price is auto-calculated by distance' : 'Track your livestock transport — mark complete on arrival'}
          </p>
        </div>
        {!isTransporter && (
          <Link to="/transport/add" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', textDecoration: 'none', padding: '10px 20px', borderRadius: 10, fontSize: 14, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
            <Truck size={16} /> New Request
          </Link>
        )}
      </div>

      {requests.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { icon: <Clock size={18} />,        label: 'Pending',   val: pending,   color: '#854D0E' },
            { icon: <Truck size={18} />,         label: 'Active',    val: assigned,  color: '#166534' },
            { icon: <CheckCircle2 size={18} />,  label: 'Completed', val: completed, color: '#5A7A3E' },
          ].map(p => (
            <div key={p.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 18px', borderRadius: 10, border: '1.5px solid #E8E0D0', background: '#FFFEF9' }}>
              <span style={{ color: p.color }}>{p.icon}</span>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: p.color, lineHeight: 1 }}>{p.val}</div>
                <div style={{ fontSize: 11, color: '#7A8C6E' }}>{p.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#5A7A3E', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
          {isTransporter ? 'All Requests' : 'Your Requests'}
        </span>
        <div style={{ flex: 1, height: 1.5, background: '#D4C9B0', borderRadius: 2 }} />
      </div>

      {loading && [1, 2, 3].map(i => (
        <div key={i} style={{ height: 100, background: '#E8E0D0', borderRadius: 12, marginBottom: 12, opacity: 1 - i * .2 }} />
      ))}

      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderLeft: '4px solid #DC2626', borderRadius: 10, padding: '14px 18px', color: '#991B1B', fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={16} /> {error}
          <button onClick={() => dispatch(fetchTransportRequests())} style={{ marginLeft: 12, fontSize: 13, color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Retry</button>
        </div>
      )}

      {!loading && requests.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: '#FFFEF9', borderRadius: 16, border: '2px dashed #D4C9B0' }}>
          <Truck size={56} color="#D4C9B0" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1B3A0F', marginBottom: 6 }}>
            {isTransporter ? 'No open requests right now' : 'No transport requests yet'}
          </div>
          {!isTransporter && (
            <Link to="/transport/add" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', textDecoration: 'none', padding: '11px 24px', borderRadius: 10, fontSize: 14, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
              <Truck size={16} /> Request Transport
            </Link>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {requests.map((req, i) => {
          const sm          = STATUS_META[req.status] ?? STATUS_META.PENDING;
          const drvLoc      = driverLocs[req.id];
          const isAccepting = accepting  === req.id;
          const isCompleting = completing === req.id;
          const vs          = req.vehicle_size_preference;
          const vsLabel     = vs === 'LARGE' ? 'Large Carrier' : vs === 'MEDIUM' ? 'Medium Truck' : 'Pickup Truck';
          const originLat   = (req as any).origin_lat as number | null;
          const originLng   = (req as any).origin_lng as number | null;
          const pastoralistName  = (req as any).requester_name  || 'Pastoralist';
          const pastoralistPhone = (req as any).requester_phone || '';

          return (
            <div key={req.id} className="ap-tr-card" style={{ animationDelay: `${i * .04}s`, borderLeft: `4px solid ${sm.border}` }}>

              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: sm.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: sm.color, flexShrink: 0 }}>
                    {sm.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#1B3A0F' }}>
                      Request #{req.id} · {req.animal_count} animal{req.animal_count !== 1 ? 's' : ''}
                    </div>
                    <div style={{ fontSize: 13, color: '#5A7A3E', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Navigation size={12} /> {req.destination_name || '—'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 12px', borderRadius: 20, background: sm.bg, color: sm.color, border: `1px solid ${sm.border}`, display: 'flex', alignItems: 'center', gap: 5 }}>
                    {sm.icon} {sm.label}
                  </span>
                  {vs && (
                    <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 12, background: '#F5F0E8', color: '#7A6A5A', border: '1px solid #D4C9B0', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Truck size={11} /> {vsLabel}
                    </span>
                  )}
                </div>
              </div>

              {req.trip_cost && req.status !== 'PENDING' && (
                <div style={{ background: '#F0F7E8', border: '1.5px solid #C8D8B0', borderRadius: 9, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#5A7A3E', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 2 }}>Trip Cost</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#2D5016' }}>KES {Number(req.trip_cost).toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: '#7A8C6E', marginTop: 2 }}>Calculated by distance · KES 15 per km per animal</div>
                  </div>
                  <div style={{ fontSize: 13, fontFamily: "'Georgia',serif" }}>
                    {req.payment_status === 'PAID'
                      ? <span style={{ color: '#166534', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}><CheckCircle2 size={14} /> Paid</span>
                      : req.status === 'COMPLETED'
                        ? <span style={{ color: '#854D0E', fontWeight: 700 }}>Payment due</span>
                        : <span style={{ color: '#5A7A3E' }}>Payable on completion</span>}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: '8px 20px', marginBottom: 14 }}>
                {[
                  { icon: <Calendar size={12} />, label: 'Date',  val: req.preferred_date || '—' },
                  { icon: <Clock size={12} />,    label: 'Time',  val: req.preferred_time_window || 'ANY' },
                  ...(isTransporter ? [
                    { icon: <Navigation size={12} />, label: 'Pastoralist', val: pastoralistName },
                    { icon: <Phone size={12} />,      label: 'Phone',       val: pastoralistPhone || '—' },
                  ] : []),
                  ...(!isTransporter && req.accepted_by_name ? [
                    { icon: <Truck size={12} />,  label: 'Driver',       val: req.accepted_by_name },
                    { icon: <Phone size={12} />,  label: 'Driver Phone', val: req.accepted_by_phone || '—' },
                  ] : []),
                ].map(({ icon, label, val }) => (
                  <div key={label}>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: '#9AA88A', marginBottom: 2, display: 'flex', alignItems: 'center', gap: 3 }}>
                      {icon} {label}
                    </div>
                    <div style={{ fontSize: 13, color: '#1B3A0F', fontWeight: 600 }}>{val}</div>
                  </div>
                ))}
              </div>

              {/* Driver: pastoralist pickup location */}
              {isTransporter && (req.status === 'ASSIGNED' || req.status === 'IN_TRANSIT') && originLat !== null && originLng !== null && (
                <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 10, padding: '14px 16px', marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#166534', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} /> Pastoralist Pickup Location — Navigate Here
                  </div>
                  <div style={{ fontSize: 13, color: '#166534', marginBottom: 10 }}>
                    {pastoralistName}
                    {pastoralistPhone && (
                      <> · <a href={`tel:${pastoralistPhone}`} style={{ color: '#2D5016', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}><Phone size={12} /> Call</a></>
                    )}
                    <br /><span style={{ fontSize: 12, color: '#16A34A' }}>{originLat.toFixed(5)}, {originLng.toFixed(5)}</span>
                  </div>
                  <a href={`https://www.google.com/maps?q=${originLat},${originLng}`} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#2D5016', color: '#E8F5D0', borderRadius: 9, textDecoration: 'none', fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
                    <Map size={14} /> Navigate on Google Maps
                  </a>
                </div>
              )}

              {/* Pastoralist: live driver location */}
              {isPastoralist && drvLoc && (req.status === 'ASSIGNED' || req.status === 'IN_TRANSIT') && (
                <div style={{ background: '#EDE9FE', border: '1px solid #C4B5FD', borderRadius: 10, padding: '14px 16px', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span className="live-dot" />
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#5B21B6' }}>Driver Location — Live</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#4C1D95', marginBottom: 12 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Truck size={13} /> {drvLoc.driver_name || 'Driver'}{drvLoc.vehicle_registration && ` · ${drvLoc.vehicle_registration}`}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <MapPin size={13} /> {drvLoc.lat.toFixed(5)}, {drvLoc.lng.toFixed(5)}
                    </span>
                    {drvLoc.driver_phone && (
                      <a href={`tel:${drvLoc.driver_phone}`} style={{ color: '#5B21B6', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <Phone size={12} /> Call Driver
                      </a>
                    )}
                  </div>
                  <a href={`https://www.google.com/maps?q=${drvLoc.lat},${drvLoc.lng}`} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#5B21B6', color: '#fff', borderRadius: 9, textDecoration: 'none', fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
                    <Map size={14} /> Open in Google Maps
                  </a>
                </div>
              )}

              {acceptErr[req.id] && (
                <div style={{ fontSize: 13, color: '#991B1B', background: '#FEE2E2', borderRadius: 8, padding: '8px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} /> {acceptErr[req.id]}
                </div>
              )}
              {completeErr[req.id] && (
                <div style={{ fontSize: 13, color: '#991B1B', background: '#FEE2E2', borderRadius: 8, padding: '8px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} /> {completeErr[req.id]}
                </div>
              )}

              {isTransporter && req.status === 'PENDING' && (
                <button className="ap-action-btn" onClick={() => handleAccept(req.id)} disabled={isAccepting}
                  style={{ ...btnBase, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', opacity: isAccepting ? 0.7 : 1, cursor: isAccepting ? 'not-allowed' : 'pointer' }}>
                  {isAccepting ? <><Loader2 size={16} style={spinStyle} /> Accepting…</> : <><CheckCircle2 size={16} /> Accept This Request</>}
                </button>
              )}

              {isTransporter && (req.status === 'ASSIGNED' || req.status === 'IN_TRANSIT') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#166534', background: '#DCFCE7', borderRadius: 9, padding: '10px 14px', marginTop: 4 }}>
                  <span className="live-dot" /> Your location is being shared with the pastoralist every 15 seconds
                </div>
              )}

              {isPastoralist && (req.status === 'ASSIGNED' || req.status === 'IN_TRANSIT') && (
                <div style={{ marginTop: 4 }}>
                  <div style={{ fontSize: 12, color: '#7A8C6E', marginBottom: 8, fontStyle: 'italic' }}>
                    Has the driver arrived and delivered your animals?
                  </div>
                  <button className="ap-action-btn" onClick={() => handleMarkComplete(req.id)} disabled={isCompleting}
                    style={{ ...btnBase, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', opacity: isCompleting ? 0.7 : 1, cursor: isCompleting ? 'not-allowed' : 'pointer' }}>
                    {isCompleting ? <><Loader2 size={16} style={spinStyle} /> Confirming…</> : <><PackageCheck size={16} /> Mark Delivery Complete</>}
                  </button>
                </div>
              )}

              {payResult[req.id] && (
                <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#166534', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={14} /> {payResult[req.id]}
                </div>
              )}

              {isPastoralist && req.status === 'COMPLETED' && (req as any).payment_status === 'PENDING' && req.trip_cost && (
                <button className="ap-action-btn" onClick={() => handlePayment(req.id)} disabled={paying === req.id}
                  style={{ ...btnBase, marginTop: 10, background: 'linear-gradient(135deg,#1E40AF,#1D4ED8)', color: '#fff', opacity: paying === req.id ? 0.7 : 1, cursor: paying === req.id ? 'not-allowed' : 'pointer' }}>
                  {paying === req.id ? <><Loader2 size={16} style={spinStyle} /> Processing…</> : <><CreditCard size={16} /> Pay KES {Number(req.trip_cost).toLocaleString()} via M-Pesa</>}
                </button>
              )}

              {isPastoralist && req.status === 'COMPLETED' && (req as any).payment_status === 'PAID' && (
                <div style={{ marginTop: 10, fontSize: 13, color: '#166534', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={14} /> Paid · Receipt: {(req as any).mpesa_receipt || '—'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TransportRequests;