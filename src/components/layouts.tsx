import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { RootState } from '../app/store';
import { jwtDecode } from 'jwt-decode';
import api from '../services/api';
import {
  Home, Beef, Plus, Truck, Package, Car, ClipboardList,
  Syringe, ShoppingCart, Tag, Wallet, TrendingUp,
  Bell, User, ScrollText, LogOut, FileText, Map,
  Activity, ChevronRight
} from 'lucide-react';

interface NavItem {
  icon: React.ReactNode;
  text: string;
  path: string;
  roles: string[];
  group: 'main' | 'vet' | 'market' | 'account';
}

const iconSize = 16;

const ALL_NAV: NavItem[] = [
  // Main
  { icon: <Home size={iconSize} />,         text: 'Dashboard',         path: '/',                roles: ['ADMIN','PASTORALIST','VET','TRANSPORTER','BUYER'], group: 'main'    },
  { icon: <Beef size={iconSize} />,          text: 'My Livestock',      path: '/livestock',       roles: ['ADMIN','PASTORALIST'],                            group: 'main'    },
  { icon: <Plus size={iconSize} />,          text: 'Add Animal',        path: '/livestock/add',   roles: ['ADMIN','PASTORALIST'],                            group: 'main'    },
  { icon: <Truck size={iconSize} />,         text: 'Transport',         path: '/transport',       roles: ['ADMIN','PASTORALIST','TRANSPORTER'],               group: 'main'    },
  { icon: <Package size={iconSize} />,       text: 'Request Transport', path: '/transport/add',   roles: ['ADMIN','PASTORALIST'],                            group: 'main'    },
  { icon: <Car size={iconSize} />,           text: 'My Vehicle',        path: '/my-vehicle',      roles: ['TRANSPORTER'],                                    group: 'main'    },
  { icon: <Map size={iconSize} />,           text: 'Trip History',      path: '/trip-manifest',   roles: ['TRANSPORTER'],                                    group: 'main'    },
  // Vet
  { icon: <Syringe size={iconSize} />,       text: 'Vet Requests',      path: '/vet-requests',    roles: ['ADMIN','PASTORALIST','VET'],                      group: 'vet'     },
  { icon: <ClipboardList size={iconSize} />, text: 'Health Records',    path: '/health-records',  roles: ['ADMIN','VET'],                                    group: 'vet'     },
  // Market
  { icon: <ShoppingCart size={iconSize} />,  text: 'Marketplace',       path: '/marketplace',     roles: ['ADMIN','PASTORALIST','BUYER'],                    group: 'market'  },
  { icon: <FileText size={iconSize} />,      text: 'My Listings',       path: '/my-listings',     roles: ['ADMIN','PASTORALIST'],                            group: 'market'  },
  { icon: <Tag size={iconSize} />,           text: 'Sell Animal',       path: '/marketplace/add', roles: ['ADMIN','PASTORALIST'],                            group: 'market'  },
  { icon: <Wallet size={iconSize} />,        text: 'Transactions',      path: '/transactions',    roles: ['ADMIN','PASTORALIST','BUYER','VET','TRANSPORTER'], group: 'market'  },
  { icon: <TrendingUp size={iconSize} />,    text: 'Market Prices',     path: '/prices',          roles: ['ADMIN','PASTORALIST','BUYER',],              group: 'market'  },
  // Account
  { icon: <Bell size={iconSize} />,          text: 'Notifications',     path: '/notifications',   roles: ['ADMIN','PASTORALIST','VET','TRANSPORTER','BUYER'], group: 'account' },
  { icon: <User size={iconSize} />,          text: 'Profile',           path: '/profile',         roles: ['ADMIN','PASTORALIST','VET','TRANSPORTER','BUYER'], group: 'account' },
  { icon: <Activity size={iconSize} />,      text: 'Activity Logs',     path: '/activity-logs',   roles: ['ADMIN',], group: 'account' },
];

const GROUP_LABELS: Record<string, string> = {
  main: 'Main', vet: 'Veterinary', market: 'Marketplace', account: 'Account',
};
const SIDEBAR_W = 248;

const injectLayoutStyles = () => {
  if (document.getElementById('ap-layout-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-layout-styles';
  s.textContent = `
    .ap-nav-item{display:flex;align-items:center;gap:11px;padding:10px 16px;border-radius:8px;
      margin:1px 8px;text-decoration:none;color:rgba(232,245,208,.7);font-size:14px;
      font-family:'Georgia',serif;transition:background .15s,color .15s;
      cursor:pointer;border:none;background:none;width:calc(100% - 16px);text-align:left;}
    .ap-nav-item:hover{background:rgba(168,208,96,.1);color:#E8F5D0;}
    .ap-nav-item.active{background:rgba(168,208,96,.18);color:#A8D060;font-weight:700;}
    .ap-nav-icon{width:22px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
    .ap-nav-group-label{font-size:10px;font-weight:700;text-transform:uppercase;
      letter-spacing:1.5px;color:rgba(168,208,96,.45);padding:18px 24px 6px;
      font-family:'Georgia',serif;}
    .ap-hamburger{background:none;border:none;cursor:pointer;padding:6px;
      display:flex;flex-direction:column;gap:5px;}
    .ap-hamburger span{display:block;width:22px;height:2px;background:#E8F5D0;
      border-radius:2px;transition:all .25s;}
    .ap-overlay{display:none;}
    @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
    .ap-notif-badge{animation:pulse 2s ease infinite;}
    @media(max-width:768px){
      .ap-sidebar{transform:translateX(-100%);transition:transform .25s ease!important;}
      .ap-sidebar.open{transform:translateX(0)!important;}
      .ap-overlay{display:block;position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:99;}
      .ap-main-area{margin-left:0!important;}
      .ap-topbar-title{display:block!important;}
    }
  `;
  document.head.appendChild(s);
};

function getRoleLabel(role: string | null): string {
  const map: Record<string, string> = {
    PASTORALIST: 'Pastoralist', VET: 'Veterinarian',
    TRANSPORTER: 'Transporter', BUYER: 'Buyer', ADMIN: 'Administrator',
  };
  return map[role ?? ''] ?? 'User';
}

function getUsernameFromToken(token: string | null): string {
  if (!token) return 'User';
  try { const d: any = jwtDecode(token); return d.username || d.user || 'User'; }
  catch { return 'User'; }
}

const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { token, user_type } = useSelector((s: RootState) => s.auth);

  React.useEffect(() => { injectLayoutStyles(); }, []);

  const role     = user_type?.toUpperCase() ?? '';
  const username = getUsernameFromToken(token);

  useEffect(() => {
    if (!token) return;
    const fetch = async () => {
      try {
        const r = await api.get('/notifications/unread-count/');
        setUnreadCount(r.data.unread ?? 0);
      } catch { }
    };
    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (location.pathname === '/notifications') setUnreadCount(0);
  }, [location.pathname]);

  const navItems = ALL_NAV.filter(item => item.roles.includes(role));
  const groups   = ['main', 'vet', 'market', 'account'] as const;
  const handleLogout = () => { dispatch(logout()); navigate('/login'); };

  const SidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Brand */}
      <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid rgba(168,208,96,.15)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10,
            background: 'rgba(168,208,96,.15)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(168,208,96,.25)' }}>
            <Beef size={18} color="#A8D060" />
          </div>
          <div>
            <div style={{ color: '#E8F5D0', fontWeight: 700, fontSize: 16,
              lineHeight: 1, fontFamily: "'Georgia',serif" }}>AgriPulse</div>
            <div style={{ color: 'rgba(168,208,96,.6)', fontSize: 11,
              marginTop: 2, fontFamily: "'Georgia',serif" }}>Kajiado County</div>
          </div>
        </div>
      </div>

      {/* User badge */}
      <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(168,208,96,.1)',
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%',
          background: 'rgba(168,208,96,.15)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          flexShrink: 0 }}>
          <User size={14} color="#A8D060" />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: '#E8F5D0', fontSize: 13, fontWeight: 600,
            fontFamily: "'Georgia',serif",
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {username}
          </div>
          <div style={{ color: 'rgba(168,208,96,.7)', fontSize: 11,
            fontFamily: "'Georgia',serif" }}>
            {getRoleLabel(role)}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {groups.map(group => {
          const items = navItems.filter(n => n.group === group);
          if (!items.length) return null;
          return (
            <div key={group}>
              <div className="ap-nav-group-label">{GROUP_LABELS[group]}</div>
              {items.map(item => {
                const isActive = location.pathname === item.path ||
                  (item.path !== '/' && location.pathname.startsWith(item.path));
                const isNotif  = item.path === '/notifications';
                return (
                  <Link key={item.text} to={item.path}
                    className={`ap-nav-item${isActive ? ' active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                    style={{ position: 'relative' }}>
                    <span className="ap-nav-icon">{item.icon}</span>
                    {item.text}
                    {isNotif && unreadCount > 0 && (
                      <span style={{ marginLeft: 'auto', background: '#DC2626',
                        color: '#fff', fontSize: 10, fontWeight: 700,
                        padding: '1px 6px', borderRadius: 10, minWidth: 18,
                        textAlign: 'center' }}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid rgba(168,208,96,.1)' }}>
        <button className="ap-nav-item" onClick={handleLogout}>
          <span className="ap-nav-icon"><LogOut size={iconSize} /></span>
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F5F0E8',
      fontFamily: "'Georgia','Times New Roman',serif" }}>

      {sidebarOpen && (
        <div className="ap-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`ap-sidebar${sidebarOpen ? ' open' : ''}`}
        style={{ width: SIDEBAR_W, flexShrink: 0, position: 'fixed',
          top: 0, bottom: 0, left: 0,
          background: 'linear-gradient(180deg,#1B3A0F 0%,#162E0A 100%)',
          zIndex: 100, overflowY: 'auto', transition: 'transform .25s ease' }}>
        <SidebarContent />
      </aside>

      <div className="ap-main-area"
        style={{ flex: 1, marginLeft: SIDEBAR_W, display: 'flex',
          flexDirection: 'column', minHeight: '100vh' }}>

        <header style={{ position: 'sticky', top: 0, zIndex: 50,
          background: 'rgba(245,240,232,.92)', backdropFilter: 'blur(8px)',
          borderBottom: '1.5px solid #E8E0D0', padding: '0 28px', height: 60,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          <button className="ap-hamburger"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ display: 'none' }} aria-label="Open menu">
            <span /><span /><span />
          </button>

          <div className="ap-topbar-title"
            style={{ display: 'none', fontWeight: 700, color: '#1B3A0F',
              fontSize: 16, fontFamily: "'Georgia',serif" }}>
            AgriPulse
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link to="/notifications" onClick={() => setUnreadCount(0)}
              style={{ position: 'relative', display: 'flex', alignItems: 'center',
                justifyContent: 'center', width: 38, height: 38, borderRadius: 10,
                background: unreadCount > 0 ? '#FEF2F2' : '#F5F0E8',
                border: `1.5px solid ${unreadCount > 0 ? '#FECACA' : '#E8E0D0'}`,
                textDecoration: 'none', transition: 'background .2s,border-color .2s',
                color: unreadCount > 0 ? '#DC2626' : '#5A7A3E' }}>
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="ap-notif-badge"
                  style={{ position: 'absolute', top: -5, right: -5,
                    background: '#DC2626', color: '#fff', fontSize: 10,
                    fontWeight: 700, padding: '1px 5px', borderRadius: 10,
                    minWidth: 18, textAlign: 'center',
                    border: '2px solid #FAF6EE', lineHeight: '14px' }}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <span style={{ background: '#E8F5D0', color: '#2D5016', fontSize: 12,
              fontWeight: 700, padding: '4px 14px', borderRadius: 20,
              border: '1px solid #C8D8B0', fontFamily: "'Georgia',serif" }}>
              {getRoleLabel(role)}
            </span>
          </div>
        </header>

        <main style={{ flex: 1, padding: '32px 32px 48px' }}>
          <Outlet />
        </main>

        <footer style={{ padding: '16px 32px', borderTop: '1px solid #E8E0D0',
          color: '#9AA88A', fontSize: 12, fontFamily: "'Georgia',serif",
          fontStyle: 'italic' }}>
          AgriPulse — Kajiado County Livestock Management Platform
        </footer>
      </div>
    </div>
  );
};

export default Layout;