
import React, { useEffect, useState } from 'react';
import api from '../services/api';
import {
  Bell,
  Clock3,
  AlertTriangle,
  CheckCircle2,
  Info,
  CreditCard,
  Syringe,
  MailCheck,
} from 'lucide-react';

interface Notification {
  id: number;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
  related_transport_id?: number;
  related_listing_id?: number;
}

const TYPE_META: Record<
  string,
  {
    icon: React.ReactNode;
    color: string;
    bg: string;
  }
> = {
  REMINDER: {
    icon: <Clock3 size={18} />,
    color: '#854D0E',
    bg: '#FEF9C3',
  },

  ALERT: {
    icon: <AlertTriangle size={18} />,
    color: '#991B1B',
    bg: '#FEE2E2',
  },

  CONFIRMATION: {
    icon: <CheckCircle2 size={18} />,
    color: '#166534',
    bg: '#DCFCE7',
  },

  INFO: {
    icon: <Info size={18} />,
    color: '#1E40AF',
    bg: '#DBEAFE',
  },

  PAYMENT: {
    icon: <CreditCard size={18} />,
    color: '#5C3317',
    bg: '#FAE5D3',
  },

  VET_REQUEST: {
    icon: <Syringe size={18} />,
    color: '#6B21A8',
    bg: '#F3E8FF',
  },
};

const injectNotifStyles = () => {
  if (document.getElementById('ap-notif-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-notif-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .ap-notif-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:16px 18px;animation:fadeUp .3s ease both;
      transition:box-shadow .15s;}
    .ap-notif-card.unread{background:linear-gradient(135deg,#FFFEF9 80%,#F0F7E8 100%);border-color:#C8D8B0;}
    .ap-notif-card:hover{box-shadow:0 2px 12px rgba(45,80,22,.08);}
    .ap-mark-btn:hover{background:#E8F5D0!important;}
  `;
  document.head.appendChild(s);
};

export const Notifications: React.FC = () => {
  const [notifs,  setNotifs]  = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState<'all' | 'unread'>('all');

  useEffect(() => {
    injectNotifStyles();
    fetchNotifs();
  }, []);

  const fetchNotifs = async () => {
    try {
      const r = await api.get('/notifications/');
      setNotifs(r.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const markRead = async (id: number) => {
    await api.patch(`/notifications/${id}/`, { is_read: true });
    setNotifs(n => n.map(x => x.id === id ? { ...x, is_read: true } : x));
  };

  const markAllRead = async () => {
    await api.post('/notifications/mark-all-read/');
    setNotifs(n => n.map(x => ({ ...x, is_read: true })));
  };

  const displayed = filter === 'unread' ? notifs.filter(n => !n.is_read) : notifs;
  const unreadCount = notifs.filter(n => !n.is_read).length;

  return (
    <div style={{ fontFamily: "'Georgia','Times New Roman',serif" }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 700, color: '#1B3A0F' }}>
            Notifications
            {unreadCount > 0 && (
              <span style={{ marginLeft: 10, fontSize: 13, fontWeight: 700, background: '#DC2626', color: '#fff',
                padding: '2px 10px', borderRadius: 20, verticalAlign: 'middle' }}>
                {unreadCount} new
              </span>
            )}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#7A8C6E', fontStyle: 'italic' }}>System alerts, pooling updates and payment confirmations</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', background: '#F5F0E8', borderRadius: 8, padding: 3, border: '1.5px solid #D4C9B0' }}>
            {(['all', 'unread'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding: '6px 16px', borderRadius: 6, border: 'none', cursor: 'pointer',
                  background: filter === f ? '#2D5016' : 'transparent',
                  color: filter === f ? '#E8F5D0' : '#5A7A3E',
                  fontWeight: 700, fontSize: 13, fontFamily: "'Georgia',serif", transition: 'all .15s' }}>
                {f === 'all' ? 'All' : `Unread (${unreadCount})`}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              style={{ padding: '8px 16px', background: '#F5F0E8', color: '#2D5016',
                border: '2px solid #C8D8B0', borderRadius: 9, cursor: 'pointer',
                fontSize: 13, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
  <MailCheck size={14} />
  <span>Mark all read</span>
</div>
            </button>
          )}
        </div>
      </div>

      {loading && [1, 2, 3].map(i => (
        <div key={i} style={{ height: 72, background: '#E8E0D0', borderRadius: 12, marginBottom: 10, opacity: 1 - i * 0.2 }} />
      ))}

      {!loading && displayed.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: '#FFFEF9', borderRadius: 16, border: '2px dashed #D4C9B0' }}>
         <div
  style={{
    width: 68,
    height: 68,
    borderRadius: '50%',
    background: '#F0F7E8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px',
  }}
>
  <Bell size={34} color="#5A7A3E" />
</div>
          <div style={{ fontSize: 16, color: '#7A8C6E', fontStyle: 'italic' }}>
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {displayed.map((n, i) => {
          const tm = TYPE_META[n.notification_type] ?? TYPE_META.INFO;
          return (
            <div key={n.id} className={`ap-notif-card${n.is_read ? '' : ' unread'}`}
              style={{ animationDelay: `${i * 0.04}s`, borderLeft: n.is_read ? '1.5px solid #E8E0D0' : '4px solid #A8D060' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div
  style={{
    width: 40,
    height: 40,
    borderRadius: 10,
    background: tm.bg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: tm.color,
    flexShrink: 0,
  }}
>
  {tm.icon}
</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#1B3A0F' }}>{n.title}</span>
                    {!n.is_read && (
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16A34A', display: 'inline-block' }} />
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: '#5A7A3E', lineHeight: 1.6, marginBottom: 8 }}>{n.message}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 11, color: '#9AA88A' }}>
                      {new Date(n.created_at).toLocaleString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {!n.is_read && (
                      <button className="ap-mark-btn" onClick={() => markRead(n.id)}
                        style={{ fontSize: 12, color: '#2D5016', background: '#F0F7E8',
                          border: '1px solid #C8D8B0', borderRadius: 8, padding: '4px 12px',
                          cursor: 'pointer', fontFamily: "'Georgia',serif", transition: 'background .15s' }}>
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Notifications;