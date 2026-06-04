import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store';
import { jwtDecode } from 'jwt-decode';
import api from '../services/api';
import {
  User,
  Shield,
  Truck,
  ShoppingCart,
  Stethoscope,
  Settings,
  Phone,
  MapPinned,
  Map,
  KeyRound,
  Pencil,
  Check,
  X,
  Loader2,
} from 'lucide-react';
const ROLE_META: Record<
  string,
  {
    label: string;
    icon: React.ReactNode;
    color: string;
    bg: string;
  }
> = {
  PASTORALIST: {
    label: 'Pastoralist',
    icon: <Shield size={14} />,
    color: '#2D5016',
    bg: '#E8F5D0',
  },
  VET: {
    label: 'Veterinarian',
    icon: <Stethoscope size={14} />,
    color: '#1A5276',
    bg: '#D6EAF8',
  },
  TRANSPORTER: {
    label: 'Transporter',
    icon: <Truck size={14} />,
    color: '#7D4600',
    bg: '#FDEBD0',
  },
  BUYER: {
    label: 'Buyer',
    icon: <ShoppingCart size={14} />,
    color: '#5C3317',
    bg: '#FAE5D3',
  },
  ADMIN: {
    label: 'Admin',
    icon: <Settings size={14} />,
    color: '#1A1A1A',
    bg: '#F5F5F5',
  },
};

const injectStyles = () => {
  if (document.getElementById('ap-profile-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-profile-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-pf-input{width:100%;padding:12px 14px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:15px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s,box-shadow .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-pf-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.13);}
    .ap-edit-btn:hover{opacity:.9;transform:translateY(-1px);}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:    {fontFamily:"'Georgia','Times New Roman',serif",maxWidth:640},
  card:    {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'28px 32px',marginBottom:16,animation:'fadeUp .35s ease both'},
  stitle:  {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',color:'#5A7A3E',marginBottom:16,paddingBottom:8,borderBottom:'1.5px solid #D4C9B0'},
  two:     {display:'grid',gridTemplateColumns:'1fr 1fr',gap:16},
  fg:      {marginBottom:16},
  lbl:     {display:'block',fontSize:12,fontWeight:600,color:'#2D4A1E',marginBottom:6,textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  spin:    {width:16,height:16,border:'2px solid rgba(232,245,208,.3)',borderTop:'2px solid #E8F5D0',borderRadius:'50%',animation:'spin .8s linear infinite',display:'inline-block'},
};

const Profile: React.FC = () => {
  const { token, user_type } = useSelector((s: RootState) => s.auth);
  const [profile,   setProfile]  = useState<any>(null);
  const [editMode,  setEditMode] = useState(false);
  const [saving,    setSaving]   = useState(false);
  const [message,   setMessage]  = useState<{text:string;ok:boolean}|null>(null);
  const [form, setForm] = useState({ phone_number:'', county:'', sub_county:'' });

  useEffect(() => {
    injectStyles();
    api.get('/profiles/me/').then(r=>{
      setProfile(r.data);
      setForm({
        phone_number: r.data.phone_number||'',
        county:       r.data.county||'',
        sub_county:   r.data.sub_county||'',
      });
    }).catch(console.error);
  }, []);

  let username = 'User';
  try { if(token){ const d:any=jwtDecode(token); username=d.username||d.user||'User'; } } catch{}

  const role = (user_type||'').toUpperCase();
  const rm   = ROLE_META[role]??ROLE_META.PASTORALIST;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(p=>({...p,[e.target.name]:e.target.value}));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      // ✅ Removed preferred_language from patch payload
      await api.patch(`/profiles/${profile.id}/`, form);
      const r = await api.get('/profiles/me/');
      setProfile(r.data);
      setEditMode(false);
      setMessage({text:'Profile updated successfully',ok:true});
    } catch {
      setMessage({text:'Update failed. Please try again.',ok:false});
    } finally { setSaving(false); }
  };

  if (!profile) return (
    <div style={{display:'flex',alignItems:'center',gap:10,padding:20,color:'#5A7A3E',fontFamily:"'Georgia',serif"}}>
      <Loader2 size={18} className="animate-spin" />
      Loading profile…
    </div>
  );

  return (
    <div style={S.page}>
      <h2 style={{fontSize:24,fontWeight:700,color:'#1B3A0F',marginBottom:4}}>My Profile</h2>
      <p style={{fontSize:13,color:'#7A8C6E',fontStyle:'italic',marginBottom:24}}>Manage your account information</p>

      {message && (
        <div style={{background:message.ok?'#DCFCE7':'#FEE2E2',border:`1px solid ${message.ok?'#86EFAC':'#FCA5A5'}`,
          borderLeft:`4px solid ${message.ok?'#16A34A':'#DC2626'}`,borderRadius:8,
          padding:'12px 16px',marginBottom:20,color:message.ok?'#166534':'#991B1B',fontSize:14,fontFamily:"'Georgia',serif"}}>
         <div style={{ display:'flex', alignItems:'center', gap:8 }}>
  {message.ok && <Check size={16} />}
  {!message.ok && <X size={16} />}
  <span>{message.text}</span>
</div>
        </div>
      )}

      {/* ── Avatar / identity card ── */}
      <div style={S.card}>
        <div style={{display:'flex',alignItems:'center',gap:20,flexWrap:'wrap'}}>
          <div style={{width:72,height:72,borderRadius:'50%',
            background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
            display:'flex',alignItems:'center',justifyContent:'center',
            fontSize:28,color:'#E8F5D0',fontWeight:700,fontFamily:"'Georgia',serif",flexShrink:0}}>
           <User size={30} />
          </div>
          <div>
            <div style={{fontSize:20,fontWeight:700,color:'#1B3A0F'}}>{username}</div>
            <div style={{display:'flex',alignItems:'center',gap:8,marginTop:6}}>
              <span style={{fontSize:13,fontWeight:700,padding:'3px 14px',borderRadius:20,
                background:rm.bg,color:rm.color,border:`1px solid ${rm.color}30`}}>
               <div style={{display:'flex',alignItems:'center',gap:6}}>
  {rm.icon}
  <span>{rm.label}</span>
</div>
              </span>
            </div>
          </div>
          {!editMode && (
            <button className="ap-edit-btn" onClick={()=>setEditMode(true)}
              style={{marginLeft:'auto',padding:'10px 20px',background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                color:'#E8F5D0',border:'none',borderRadius:10,cursor:'pointer',fontSize:14,fontWeight:700,
                fontFamily:"'Georgia',serif",transition:'opacity .2s,transform .15s'}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
  <Pencil size={16} />
  <span>Edit Profile</span>
</div>
            </button>
          )}
        </div>
      </div>

      {/* ── Details ── */}
      <div style={S.card}>
        {!editMode ? (
          <>
            <div style={S.stitle}>Contact & Location</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px 24px'}}>
              {[
  ['Phone Number', profile.phone_number || 'Not set', <Phone size={14} />],
  ['County', profile.county || 'Not set', <Map size={14} />],
  ['Sub-County', profile.sub_county || 'Not set', <MapPinned size={14} />],
  ['User ID', `#${profile.id}`, <KeyRound size={14} />],
].map(([label,value,icon])=>(
                <div key={label as string} style={{padding:'12px 0',borderBottom:'1px solid #F0EDE4'}}>
                  <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'1px',color:'#9AA88A',marginBottom:4}}>
                    <div style={{display:'flex',alignItems:'center',gap:6}}>
  {icon}
  <span>{label}</span>
</div>
                  </div>
                  <div style={{fontSize:14,fontWeight:600,color:'#1B3A0F'}}>{value}</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div style={S.stitle}>Edit Contact & Location</div>
            <div style={S.two}>
              <div style={S.fg}>
                <label style={S.lbl}>Phone Number</label>
                <input className="ap-pf-input" name="phone_number" value={form.phone_number}
                  onChange={handleChange} placeholder="+254712345678" disabled={saving}/>
              </div>
              <div style={S.fg}>
                <label style={S.lbl}>County</label>
                <input className="ap-pf-input" name="county" value={form.county}
                  onChange={handleChange} placeholder="e.g. Kajiado" disabled={saving}/>
              </div>
            </div>
            <div style={S.fg}>
              <label style={S.lbl}>Sub-County</label>
              <input className="ap-pf-input" name="sub_county" value={form.sub_county}
                onChange={handleChange} placeholder="e.g. Kajiado North" disabled={saving}/>
            </div>
            {/* ✅ preferred_language removed */}
            <div style={{display:'flex',gap:12,marginTop:8}}>
              <button type="submit" disabled={saving}
                style={{flex:1,padding:'12px',background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                  color:'#E8F5D0',border:'none',borderRadius:10,cursor:saving?'not-allowed':'pointer',
                  fontSize:15,fontWeight:700,fontFamily:"'Georgia',serif",opacity:saving?0.7:1,
                  display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
               {saving ? (
  <>
    <Loader2 size={16} className="animate-spin" />
    Saving…
  </>
) : (
  <>
    <Check size={16} />
    Save Changes
  </>
)}
              </button>
              <button type="button" onClick={()=>{setEditMode(false);setMessage(null);}} disabled={saving}
                style={{padding:'12px 22px',background:'#F5F0E8',color:'#5A7A3E',
                  border:'2px solid #D4C9B0',borderRadius:10,fontSize:14,fontWeight:600,
                  cursor:'pointer',fontFamily:"'Georgia',serif"}}>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
  <X size={16} />
  <span>Cancel</span>
</div>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;