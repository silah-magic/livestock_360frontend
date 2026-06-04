import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { RootState } from '../app/store';
import api from '../services/api';
import {
  Beef, Plus, Truck, Package, ShoppingCart, FileText, TrendingUp,
  Bell, Syringe, ClipboardList, User, Wallet, Settings, Tag,
  AlertTriangle, Heart, CheckCircle, Clock, MapPin, Car, Map,
  Activity, Star, BarChart2, CreditCard ,ChevronRight
} from 'lucide-react';

interface Module { icon: React.ReactNode; title: string; description: string; path: string; accent: string; primary?: boolean; }
interface StatCard { icon: React.ReactNode; label: string; note: string; }
interface RoleConfig { greeting: string; badgeText: string; stats: StatCard[]; modules: Module[]; }

const ROLES: Record<string, RoleConfig> = {
  PASTORALIST: {
    greeting: 'Welcome back',
    badgeText: 'Pastoralist',
    stats: [
      { icon: <Beef size={20} />,          label: 'My Animals',      note: 'Registered livestock' },
      { icon: <Truck size={20} />,         label: 'Transport',       note: 'Pending requests'     },
      { icon: <ShoppingCart size={20} />,  label: 'Active Listings', note: 'On marketplace'       },
      { icon: <AlertTriangle size={20} />, label: 'Health Alerts',   note: 'Needs attention'      },
    ],
    modules: [
      { icon: <Beef size={22} />,         title: 'My Livestock',       description: 'View and manage all your registered animals and their health status.',     path: '/livestock',      accent: '#2D5016', primary: true },
      { icon: <Plus size={22} />,         title: 'Add Animal',          description: 'Register a new animal with tag ID, breed, birth date and location.',      path: '/livestock/add',  accent: '#3B6B1A' },
      { icon: <Syringe size={22} />,      title: 'Request Vet',         description: 'Request a vet visit for a sick or injured animal.',                       path: '/vet-requests',   accent: '#1A5276' },
      { icon: <Truck size={22} />,        title: 'Transport',           description: 'Request livestock transport or check the status of your trips.',          path: '/transport',      accent: '#8B4513' },
      { icon: <Package size={22} />,      title: 'New Transport',       description: 'Submit a new transport request with pick-up point and destination.',      path: '/transport/add',  accent: '#A0522D' },
      { icon: <ShoppingCart size={22} />, title: 'Marketplace',         description: 'Browse all active livestock listings from sellers across the county.',   path: '/marketplace',    accent: '#5C7A2E' },
      { icon: <FileText size={22} />,     title: 'My Listings',         description: 'Manage animals you have listed for sale and track buyer interest.',       path: '/my-listings',    accent: '#6B8E23' },
      { icon: <TrendingUp size={22} />,   title: 'Market Prices',       description: 'Track current livestock prices across Kajiado markets.',                  path: '/prices',         accent: '#8B6914' },
      { icon: <Bell size={22} />,         title: 'Notifications',       description: 'View SMS alerts, transport updates and system notifications.',            path: '/notifications',  accent: '#7A6A5A' },
    ],
  },

  VET: {
    greeting: 'Good day, Doctor',
    badgeText: 'Veterinarian',
    stats: [
      { icon: <Clock size={20} />,        label: 'Pending Requests', note: 'Awaiting your acceptance' },
      { icon: <CheckCircle size={20} />,  label: 'Active Visits',    note: 'Accepted & in progress'   },
      { icon: <Star size={20} />,         label: 'Completed',        note: 'Visits completed'          },
      { icon: <FileText size={20} />,     label: 'Certificates',     note: 'Issued by you'             },
    ],
    modules: [
      { icon: <Syringe size={22} />,      title: 'Vet Requests',     description: 'View and accept vet visit requests from pastoralists.',                     path: '/vet-requests',   accent: '#1A5276', primary: true },
      { icon: <ClipboardList size={22} />,title: 'Health Records',   description: 'Create records for animals under your care.',                               path: '/health-records', accent: '#2D5016' },
      { icon: <TrendingUp size={22} />,   title: 'Market Prices',    description: 'View current livestock market prices.',                                     path: '/prices',         accent: '#8B6914' },
      { icon: <Bell size={22} />,         title: 'Notifications',    description: 'View vet request alerts and system notifications.',                         path: '/notifications',  accent: '#7A6A5A' },
      { icon: <User size={22} />,         title: 'My Profile',       description: 'Update your professional details and phone number.',                        path: '/profile',        accent: '#5A5A5A' },
    ],
  },

  TRANSPORTER: {
    greeting: 'Ready to roll',
    badgeText: 'Transporter',
    stats: [
      { icon: <Package size={20} />,      label: 'Open Requests',  note: 'Available to accept' },
      { icon: <Truck size={20} />,        label: 'Active Trips',   note: 'Assigned & in transit' },
      { icon: <CheckCircle size={20} />,  label: 'Completed',      note: 'This month' },
      { icon: <CreditCard size={20} />,   label: 'Earnings',       note: 'Completed trips' },
    ],
    modules: [
      { icon: <Truck size={22} />,        title: 'Transport Requests', description: 'View all open requests and accept trips.',                               path: '/transport',      accent: '#8B4513', primary: true },
      { icon: <Car size={22} />,          title: 'My Vehicle',         description: 'Register and manage your vehicle details.',                              path: '/my-vehicle',     accent: '#7D4600' },
      { icon: <Map size={22} />,          title: 'Trip History',       description: 'View all trips you have completed and earnings.',                        path: '/trip-manifest',  accent: '#A0522D' },
      { icon: <Bell size={22} />,         title: 'Notifications',      description: 'Get alerts for new requests and assignments.',                           path: '/notifications',  accent: '#7A6A5A' },
      { icon: <User size={22} />,         title: 'My Profile',         description: 'Update your vehicle and contact details.',                               path: '/profile',        accent: '#5A5A5A' },
    ],
  },

  BUYER: {
    greeting: 'Welcome back',
    badgeText: 'Buyer',
    stats: [
      { icon: <ShoppingCart size={20} />, label: 'Active Listings',  note: 'Available to buy'   },
      { icon: <Wallet size={20} />,       label: 'My Purchases',     note: 'Completed'           },
      { icon: <BarChart2 size={20} />,    label: 'Avg Cattle Price', note: 'Current market'      },
      { icon: <Bell size={20} />,         label: 'New Listings',     note: 'Since last visit'    },
    ],
    modules: [
      { icon: <ShoppingCart size={22} />, title: 'Marketplace',       description: 'Browse all active livestock listings.',                                   path: '/marketplace',    accent: '#5C7A2E', primary: true },
      { icon: <Wallet size={22} />,       title: 'My Transactions',   description: 'View your purchase history and M-Pesa transaction records.',              path: '/transactions',   accent: '#8B4513' },
      { icon: <TrendingUp size={22} />,   title: 'Market Prices',     description: 'Track livestock prices across Kajiado markets.',                          path: '/prices',         accent: '#8B6914' },
      { icon: <Bell size={22} />,         title: 'Notifications',     description: 'Get alerts when new listings are added.',                                 path: '/notifications',  accent: '#7A6A5A' },
      { icon: <User size={22} />,         title: 'My Profile',        description: 'Update your contact details.',                                            path: '/profile',        accent: '#5A5A5A' },
    ],
  },

  ADMIN: {
    greeting: 'System overview',
    badgeText: 'Administrator',
    stats: [
      { icon: <Beef size={20} />,         label: 'Total Animals',    note: 'In system'       },
      { icon: <User size={20} />,         label: 'Active Users',     note: 'All roles'        },
      { icon: <Truck size={20} />,        label: 'Pending Requests', note: 'Transport queue'  },
      { icon: <ShoppingCart size={20} />, label: 'Active Listings',  note: 'On marketplace'   },
    ],
    modules: [
      { icon: <Beef size={22} />,         title: 'All Livestock',      description: 'Manage all registered animals.',                                        path: '/livestock',      accent: '#2D5016', primary: true },
      { icon: <Syringe size={22} />,      title: 'Vet Requests',       description: 'Oversee all veterinary visit requests.',                               path: '/vet-requests',   accent: '#1A5276' },
      { icon: <ClipboardList size={22} />,title: 'Health Records',     description: 'All health records, vaccinations and certificates.',                    path: '/health-records', accent: '#1A5276' },
      { icon: <Truck size={22} />,        title: 'Transport',          description: 'All transport requests and trip assignments.',                          path: '/transport',      accent: '#8B4513' },
      { icon: <ShoppingCart size={22} />, title: 'Marketplace',        description: 'All marketplace listings.',                                            path: '/marketplace',    accent: '#5C7A2E' },
      { icon: <Wallet size={22} />,       title: 'Transactions',       description: 'All transaction history and M-Pesa receipts.',                         path: '/transactions',   accent: '#5C3317' },
      { icon: <TrendingUp size={22} />,   title: 'Market Prices',      description: 'Update livestock price data.',                                         path: '/prices',         accent: '#8B6914' },
      { icon: <Activity size={22} />,     title: 'Activity Logs',      description: 'Full audit trail of every user action.',                               path: '/activity-logs',  accent: '#374151' },
      { icon: <Bell size={22} />,         title: 'Notifications',      description: 'System-wide notifications.',                                           path: '/notifications',  accent: '#7A6A5A' },
    ],
  },
};

const injectStyles = () => {
  if (document.getElementById('ap-dashboard-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-dashboard-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    .ap-dash-card{animation:fadeUp .35s ease both;background:#FFFEF9;border-radius:12px;
      border:1.5px solid #E8E0D0;padding:20px 22px;display:flex;flex-direction:column;
      gap:10px;transition:box-shadow .2s,transform .2s,border-color .2s;
      text-decoration:none;position:relative;overflow:hidden;}
    .ap-dash-card:hover{box-shadow:0 6px 24px rgba(45,80,22,.12);transform:translateY(-2px);border-color:#C8D8B0;}
    .ap-dash-card.primary{border-color:#A8D060;background:linear-gradient(135deg,#FFFEF9 60%,#F0F7E8 100%);}
    .ap-stat-card{animation:fadeUp .3s ease both;background:#FFFEF9;border-radius:10px;
      border:1.5px solid #E8E0D0;padding:16px 18px;display:flex;align-items:center;gap:14px;}
    .ap-go-btn{margin-top:auto;display:inline-flex;align-items:center;gap:6px;
      font-size:13px;font-weight:700;color:inherit;opacity:.75;
      transition:opacity .15s,gap .15s;font-family:'Georgia',serif;}
    .ap-dash-card:hover .ap-go-btn{opacity:1;gap:10px;}
    @media(max-width:600px){.ap-modules-grid{grid-template-columns:1fr!important}.ap-stats-grid{grid-template-columns:1fr 1fr!important}}
  `;
  document.head.appendChild(s);
};

function getUsernameFromToken(token: string | null): string {
  if (!token) return 'User';
  try { const d: any = jwtDecode(token); return d.username || d.user || 'User'; }
  catch { return 'User'; }
}
function todayString(): string {
  return new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

const Dashboard: React.FC = () => {
  const { token, user_type } = useSelector((s: RootState) => s.auth);
  const animals    = useSelector((s: RootState) => s.livestock.animals);
  const transports = useSelector((s: RootState) => s.transport?.requests ?? []);
  const listings   = useSelector((s: RootState) => s.marketplace?.allListings ?? []);
  const priceState = useSelector((s: any) => s.price?.data ?? []);

  const role     = (user_type || 'PASTORALIST').toUpperCase();
  const config   = ROLES[role] ?? ROLES['PASTORALIST'];
  const username = getUsernameFromToken(token);

  const [vetStats, setVetStats] = useState<Record<string, number>>({});
  useEffect(() => {
    if (role === 'VET') {
      api.get('/vet-requests/my-stats/').then(r => setVetStats(r.data)).catch(() => {});
    }
  }, [role]);

  const counts = {
    totalAnimals:     animals.length,
    healthAlerts:     animals.filter(a => (a as any).health_status === 'RED').length,
    pendingTransport: transports.filter((t: any) => t.status === 'PENDING').length,
    activeListings:   listings.filter((l: any) => l.status === 'ACTIVE').length,
    assignedTrips:    transports.filter((t: any) => t.status === 'ASSIGNED' || t.status === 'IN_TRANSIT').length,
    completedTrips:   transports.filter((t: any) => t.status === 'COMPLETED').length,
  };

  const cattlePrices = priceState.filter((p: any) => p.species === 'CATTLE');
  const avgCattle    = cattlePrices.length
    ? Math.round(cattlePrices.reduce((s: number, p: any) => s + Number(p.average_price), 0) / cattlePrices.length)
    : 0;

  const statValues: Record<string, Record<string, string | number>> = {
    PASTORALIST: { 'My Animals': counts.totalAnimals, 'Transport': counts.pendingTransport, 'Active Listings': counts.activeListings, 'Health Alerts': counts.healthAlerts },
    VET:         { 'Pending Requests': vetStats.pending ?? '—', 'Active Visits': vetStats.accepted ?? '—', 'Completed': vetStats.completed ?? '—', 'Certificates': vetStats.certs_issued ?? '—' },
    TRANSPORTER: { 'Open Requests': counts.pendingTransport, 'Active Trips': counts.assignedTrips, 'Completed': counts.completedTrips, 'Earnings': '—' },
    BUYER:       { 'Active Listings': counts.activeListings, 'My Purchases': '—', 'Avg Cattle Price': avgCattle ? `KES ${avgCattle.toLocaleString()}` : '—', 'New Listings': counts.activeListings },
    ADMIN:       { 'Total Animals': counts.totalAnimals, 'Active Users': '—', 'Pending Requests': counts.pendingTransport, 'Active Listings': counts.activeListings },
  };
  const roleValues = statValues[role] ?? {};

  useEffect(() => { injectStyles(); }, []);

  const roleIcon: Record<string, React.ReactNode> = {
    PASTORALIST: <Beef size={48} color="#A8D060" />,
    VET:         <Syringe size={48} color="#A8D060" />,
    TRANSPORTER: <Truck size={48} color="#A8D060" />,
    BUYER:       <ShoppingCart size={48} color="#A8D060" />,
    ADMIN:       <Settings size={48} color="#A8D060" />,
  };

  return (
    <div style={{ fontFamily: "'Georgia','Times New Roman',serif", color: '#1A1A0F' }}>
      {/* Welcome Banner */}
      <div style={{ background: 'linear-gradient(135deg,#1B3A0F 0%,#2D5016 60%,#3B6B1A 100%)',
        borderRadius: 16, padding: '32px 36px', marginBottom: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 16, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 80% 50%,rgba(168,208,96,.08) 0%,transparent 65%)' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <span style={{ background: 'rgba(168,208,96,.18)', border: '1px solid rgba(168,208,96,.35)',
            color: '#A8D060', fontSize: 12, fontWeight: 700, padding: '3px 12px',
            borderRadius: 20, letterSpacing: '.8px', textTransform: 'uppercase',
            display: 'inline-block', marginBottom: 8 }}>
            {config.badgeText}
          </span>
          <h1 style={{ color: '#E8F5D0', fontSize: 26, fontWeight: 700, margin: '0 0 6px', lineHeight: 1.2 }}>
            {config.greeting}, <span style={{ color: '#A8D060' }}>{username}</span>
          </h1>
          <p style={{ color: 'rgba(232,245,208,.6)', fontSize: 14, margin: 0, fontStyle: 'italic' }}>
            {todayString()}
          </p>
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          {roleIcon[role] ?? roleIcon.ADMIN}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="ap-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 28 }}>
        {config.stats.map((stat, i) => (
          <div key={stat.label} className="ap-stat-card" style={{ animationDelay: `${i * .05}s` }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, flexShrink: 0,
              background: '#F0F7E8', display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: '#2D5016' }}>
              {stat.icon}
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1B3A0F', lineHeight: 1 }}>
                {roleValues[stat.label] ?? '—'}
              </div>
              <div style={{ fontSize: 12, color: '#2D5016', fontWeight: 600, marginTop: 2 }}>{stat.label}</div>
              <div style={{ fontSize: 11, color: '#9AA88A', marginTop: 1 }}>{stat.note}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Section heading */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#5A7A3E', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
          Quick Access
        </span>
        <div style={{ flex: 1, height: 1.5, background: '#D4C9B0', borderRadius: 2 }} />
      </div>

      {/* Module Cards */}
      <div className="ap-modules-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 16 }}>
        {config.modules.map((mod, i) => (
          <Link key={mod.title} to={mod.path}
            className={`ap-dash-card${mod.primary ? ' primary' : ''}`}
            style={{ animationDelay: `${.1 + i * .05}s`, borderLeftWidth: 4, borderLeftColor: mod.accent, color: '#1A1A0F' }}>
            {mod.primary && (
              <span style={{ position: 'absolute', top: 12, right: 14, fontSize: 10, fontWeight: 700,
                color: '#5A7A3E', textTransform: 'uppercase', letterSpacing: '.8px',
                background: '#E8F5D0', padding: '2px 8px', borderRadius: 10 }}>
                Main
              </span>
            )}
            <div style={{ width: 44, height: 44, borderRadius: 10,
              background: `${mod.accent}18`, display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: mod.accent, flexShrink: 0 }}>
              {mod.icon}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#1B3A0F', marginBottom: 4 }}>{mod.title}</div>
              <div style={{ fontSize: 13, color: '#7A8C6E', lineHeight: 1.5 }}>{mod.description}</div>
            </div>
            <div className="ap-go-btn" style={{ color: mod.accent }}>
              Open {mod.title} <ChevronRight size={14} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;