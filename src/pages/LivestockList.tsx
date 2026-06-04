import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { fetchLivestock } from '../features/livestock/livestockSlice';
import AnimalAvatar from '../components/AnimalAvatar';
import { Plus, Search, Filter, AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';

const HEALTH_META: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  GREEN:  { label: 'Healthy',  color: '#166534', bg: '#DCFCE7', border: '#86EFAC', icon: <CheckCircle2 size={13} /> },
  YELLOW: { label: 'At Risk',  color: '#854D0E', bg: '#FEF9C3', border: '#FDE047', icon: <AlertTriangle size={13} /> },
  RED:    { label: 'Ill',      color: '#991B1B', bg: '#FEE2E2', border: '#FCA5A5', icon: <AlertCircle size={13} /> },
};

const injectStyles = () => {
  if (document.getElementById('ap-ll-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-ll-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .ap-animal-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      text-decoration:none;color:#1A1A0F;display:block;
      animation:fadeUp .3s ease both;transition:box-shadow .18s,transform .18s,border-color .18s;}
    .ap-animal-card:hover{box-shadow:0 6px 22px rgba(45,80,22,.12);transform:translateY(-2px);border-color:#C8D8B0;}
    .ap-search{padding:10px 14px;border:2px solid #D4C9B0;border-radius:9px;font-size:14px;
      width:100%;box-sizing:border-box;background:#FFFEF9;color:#1A1A0F;outline:none;
      font-family:'Georgia',serif;transition:border-color .2s;}
    .ap-search:focus{border-color:#2D5016;box-shadow:0 0 0 3px rgba(45,80,22,.08);}
  `;
  document.head.appendChild(s);
};

const LivestockList: React.FC = () => {
  const dispatch  = useDispatch<AppDispatch>();
  const { animals, loading } = useSelector((s: RootState) => s.livestock);
  const userType  = useSelector((s: RootState) => s.auth.user_type);
  const canAdd    = userType === 'PASTORALIST' || userType === 'ADMIN';

  const [search,   setSearch]   = useState('');
  const [species,  setSpecies]  = useState('ALL');
  const [health,   setHealth]   = useState('ALL');

  useEffect(() => { injectStyles(); dispatch(fetchLivestock()); }, [dispatch]);

  const filtered = animals.filter(a => {
    const sp = a.species?.toUpperCase() ?? '';
    const hs = (a.health_status || 'GREEN').toUpperCase();
    const matchSearch  = !search  || a.tag_id?.toLowerCase().includes(search.toLowerCase()) || a.breed?.toLowerCase().includes(search.toLowerCase());
    const matchSpecies = species === 'ALL' || sp === species;
    const matchHealth  = health  === 'ALL' || hs === health;
    return matchSearch && matchSpecies && matchHealth;
  });

  const healthy = animals.filter(a => (a.health_status || 'GREEN') === 'GREEN').length;
  const atRisk  = animals.filter(a => a.health_status === 'YELLOW').length;
  const ill     = animals.filter(a => a.health_status === 'RED').length;

  return (
    <div style={{ fontFamily: "'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 700, color: '#1B3A0F' }}>
            My Livestock
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 700, background: '#E8F5D0', color: '#2D5016', padding: '2px 12px', borderRadius: 20, border: '1px solid #C8D8B0', verticalAlign: 'middle' }}>
              {animals.length} animals
            </span>
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#7A8C6E', fontStyle: 'italic' }}>Click an animal to view full profile, health records and certificates</p>
        </div>
        {canAdd && (
          <Link to="/livestock/add"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', textDecoration: 'none', padding: '10px 20px', borderRadius: 10, fontSize: 14, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
            <Plus size={16} /> Register Animal
          </Link>
        )}
      </div>

      {/* Health summary pills */}
      {animals.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { ...HEALTH_META.GREEN,  val: healthy, label: 'Healthy' },
            { ...HEALTH_META.YELLOW, val: atRisk,  label: 'At Risk' },
            { ...HEALTH_META.RED,    val: ill,      label: 'Ill' },
          ].map(p => (
            <div key={p.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 18px', borderRadius: 10, border: `1.5px solid ${p.border}`, background: p.bg, cursor: 'pointer' }}
              onClick={() => setHealth(health === p.label.toUpperCase().replace(' ', '') ? 'ALL' : p.label === 'Healthy' ? 'GREEN' : p.label === 'At Risk' ? 'YELLOW' : 'RED')}>
              <span style={{ color: p.color }}>{p.icon}</span>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: p.color, lineHeight: 1 }}>{p.val}</div>
                <div style={{ fontSize: 11, color: p.color }}>{p.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} color="#9AA88A" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="ap-search" placeholder="Search by tag or breed…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Filter size={14} color="#5A7A3E" />
          {['ALL', 'CATTLE', 'GOAT', 'SHEEP', 'CAMEL'].map(sp => (
            <button key={sp} onClick={() => setSpecies(sp)}
              style={{ padding: '8px 14px', border: '2px solid #D4C9B0', borderRadius: 8, background: species === sp ? '#2D5016' : '#FFFEF9', color: species === sp ? '#E8F5D0' : '#5A7A3E', cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: "'Georgia',serif", transition: 'all .15s' }}>
              {sp === 'ALL' ? 'All' : sp.charAt(0) + sp.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} style={{ height: 180, background: '#E8E0D0', borderRadius: 12, opacity: 1 - i * .1 }} />)}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: '#FFFEF9', borderRadius: 16, border: '2px dashed #D4C9B0' }}>
          <AnimalAvatar size={80} species="CATTLE" radius={16} style={{ margin: '0 auto 16px' }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1B3A0F', marginBottom: 6 }}>
            {animals.length === 0 ? 'No animals registered yet' : 'No animals match your filters'}
          </div>
          {canAdd && animals.length === 0 && (
            <Link to="/livestock/add"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, background: 'linear-gradient(135deg,#2D5016,#3B6B1A)', color: '#E8F5D0', textDecoration: 'none', padding: '11px 24px', borderRadius: 10, fontSize: 14, fontWeight: 700, fontFamily: "'Georgia',serif" }}>
              <Plus size={16} /> Register First Animal
            </Link>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
        {filtered.map((animal, i) => {
          const hs = (animal.health_status || 'GREEN').toUpperCase();
          const hm = HEALTH_META[hs] ?? HEALTH_META.GREEN;
          return (
            <Link key={animal.id} to={`/livestock/${animal.id}`}
              className="ap-animal-card"
              style={{ animationDelay: `${i * .04}s`, borderTop: `3px solid ${hm.border}` }}>

              {/* Image + header */}
              <div style={{ position: 'relative', height: 130, background: '#F0F7E8', borderRadius: '10px 10px 0 0', overflow: 'hidden' }}>
                <AnimalAvatar
                  image={animal.image as any}
                  species={animal.species}
                  tagId={animal.tag_id}
                  size={130}
                  radius={0}
                  style={{ width: '100%', height: '100%', borderRadius: 0 }}
                />
                {/* Health badge overlay */}
                <span style={{ position: 'absolute', top: 10, right: 10, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: hm.bg, color: hm.color, border: `1px solid ${hm.border}`, display: 'flex', alignItems: 'center', gap: 4, backdropFilter: 'blur(4px)' }}>
                  {hm.icon} {hm.label}
                </span>
              </div>

              {/* Details */}
              <div style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#1B3A0F', marginBottom: 4 }}>{animal.tag_id}</div>
                <div style={{ fontSize: 13, color: '#5A7A3E', marginBottom: 8 }}>
                  {animal.species?.charAt(0) + (animal.species?.slice(1).toLowerCase() ?? '')}
                  {animal.breed ? ` · ${animal.breed}` : ''}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#9AA88A', borderTop: '1px solid #F0EDE6', paddingTop: 8 }}>
                  <span>{animal.colour || 'No colour set'}</span>
                  <span style={{ color: '#2D5016', fontWeight: 600 }}>View →</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default LivestockList;