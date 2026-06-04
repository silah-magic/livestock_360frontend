import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import { fetchPriceData } from '../features/pricedata/pricedataSlice';
import {
  Beef,
  Rabbit,
  ShieldCheck,
  Info,
  Store,
  TrendingUp
} from 'lucide-react';

const SPECIES_META: Record<
  string,
  {
    icon: React.ReactNode;
    color: string;
    bg: string;
    border: string;
  }
> = {
  CATTLE: {
    icon: <Beef size={26} />,
    color:'#2D5016',
    bg:'#E8F5D0',
    border:'#C8D8B0'
  },

  GOAT: {
    icon: <Rabbit size={26} />,
    color:'#854D0E',
    bg:'#FEF9C3',
    border:'#FDE047'
  },

  SHEEP: {
    icon: <ShieldCheck size={26} />,
    color:'#1E40AF',
    bg:'#DBEAFE',
    border:'#93C5FD'
  },
};

const injectStyles = () => {
  if (document.getElementById('ap-price-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-price-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .ap-price-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:18px 20px;animation:fadeUp .3s ease both;transition:box-shadow .15s;}
    .ap-price-card:hover{box-shadow:0 3px 14px rgba(45,80,22,.09);}
    .ap-filter-btn{padding:7px 16px;border:2px solid #D4C9B0;border-radius:8px;
      background:#FFFEF9;cursor:pointer;font-size:13px;font-family:'Georgia',serif;
      transition:all .15s;font-weight:600;}
    .ap-filter-btn.active{border-color:#2D5016;background:#E8F5D0;color:#1B3A0F;}
    .ap-filter-btn:hover:not(.active){border-color:#3B6B1A;background:#F0F7E8;}
  `;
  document.head.appendChild(s);
};

// ─── Component ────────────────────────────────────────────────────────────────
const PriceData: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { data, loading, error } = useSelector((s: RootState) => s.price);
  const [filter, setFilter] = useState<'ALL'|'CATTLE'|'GOAT'|'SHEEP'>('ALL');

  useEffect(() => { injectStyles(); dispatch(fetchPriceData()); }, [dispatch]);

  const displayed = filter === 'ALL' ? data : data.filter(p => p.species === filter);

  // Group by market name
  const byMarket: Record<string, typeof data> = {};
  displayed.forEach(p => {
    if (!byMarket[p.market]) byMarket[p.market] = [];
    byMarket[p.market].push(p);
  });

  // Average price per species (for buyer dashboard stat)
  const avgBySpecies: Record<string, number> = {};
  data.forEach(p => {
    if (!avgBySpecies[p.species]) avgBySpecies[p.species] = 0;
    avgBySpecies[p.species] = (avgBySpecies[p.species] + Number(p.average_price)) / 2;
  });

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
          Market Prices
          <span style={{ marginLeft:10, fontSize:14, fontWeight:700, background:'#E8F5D0',
            color:'#2D5016', padding:'2px 12px', borderRadius:20, border:'1px solid #C8D8B0',
            verticalAlign:'middle' }}>
            {displayed.length} entries
          </span>
        </h2>
        <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
          Livestock prices across Kajiado County markets
        </p>
      </div>

      {/* Info note */}
      <div style={{ background:'#F0F7E8', border:'1.5px solid #C8D8B0', borderRadius:10,
        padding:'12px 16px', marginBottom:20, display:'flex', alignItems:'flex-start', gap:10 }}>
        <Info size={18} color="#2D5016" style={{ marginTop:2, flexShrink:0 }} />
        <div style={{ fontSize:13, color:'#2D5016', lineHeight:1.6, fontFamily:"'Georgia',serif" }}>
          Prices are reported by market agents. For live prices contact{' '}
          <strong>KACE (Kenya Agricultural Commodity Exchange)</strong> on{' '}
          <a href="tel:0800720141" style={{ color:'#2D5016', fontWeight:700 }}>0800 720 141</a>.
          Admins can add prices via the Django admin panel.
        </div>
      </div>

      {/* Species filter */}
      <div style={{ display:'flex', gap:10, marginBottom:24, flexWrap:'wrap' }}>
        {(['ALL','CATTLE','GOAT','SHEEP'] as const).map(f => (
          <button key={f} className={`ap-filter-btn${filter===f?' active':''}`}
            onClick={() => setFilter(f)}>
           <div style={{ display:'flex', alignItems:'center', gap:8 }}>
  {f === 'ALL' ? (
    <>
      <TrendingUp size={16} />
      <span>All Species</span>
    </>
  ) : (
    <>
      {SPECIES_META[f].icon}
      <span>{f.charAt(0)+f.slice(1).toLowerCase()}</span>
    </>
  )}
</div>
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[1,2,3].map(i=>(
            <div key={i} style={{height:80,background:'#E8E0D0',borderRadius:12,opacity:1-i*.2}}/>
          ))}
        </div>
      )}

      {error && (
        <div style={{ background:'#FEF2F2', border:'1px solid #FECACA',
          borderLeft:'4px solid #DC2626', borderRadius:10, padding:'14px 18px',
          color:'#991B1B', fontSize:14 }}>
          {error}
        </div>
      )}

      {!loading && displayed.length === 0 && (
        <div style={{ textAlign:'center', padding:'60px 20px', background:'#FFFEF9',
          borderRadius:16, border:'2px dashed #D4C9B0' }}>
          <div style={{
  width:64,
  height:64,
  borderRadius:'50%',
  background:'#F0F7E8',
  display:'flex',
  alignItems:'center',
  justifyContent:'center',
  margin:'0 auto 12px'
}}>
  <TrendingUp size={34} color="#5A7A3E" />
</div>
          <div style={{ fontSize:16, color:'#7A8C6E', fontStyle:'italic', marginBottom:8 }}>
            No price data available yet
          </div>
          <div style={{ fontSize:13, color:'#9AA88A' }}>
            An admin can add market prices via the Django admin panel at /admin/
          </div>
        </div>
      )}

      {/* Prices grouped by market */}
      {Object.entries(byMarket).map(([market, prices]) => (
        <div key={market} style={{ marginBottom:28 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
            <span style={{ fontSize:13, fontWeight:700, color:'#5A7A3E',
              textTransform:'uppercase', letterSpacing:'1.5px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
  <Store size={14} />
  <span>{market}</span>
</div>
            </span>
            <div style={{ flex:1, height:1.5, background:'#D4C9B0', borderRadius:2 }} />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', gap:12 }}>
            {prices.map((p, i) => {
              const sm = SPECIES_META[p.species] ?? SPECIES_META.CATTLE;
              return (
                <div key={p.id} className="ap-price-card"
                  style={{ animationDelay:`${i*.04}s`, borderLeft:`4px solid ${sm.border}` }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:10 }}>
                    <div style={{
  width:42,
  height:42,
  borderRadius:10,
  background:sm.bg,
  display:'flex',
  alignItems:'center',
  justifyContent:'center',
  color:sm.color
}}>
  {sm.icon}
</div>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700, color:'#1B3A0F' }}>
                        {p.species.charAt(0)+p.species.slice(1).toLowerCase()}
                      </div>
                      <div style={{ fontSize:11, color:'#9AA88A' }}>
                        {new Date(p.date).toLocaleDateString('en-KE',
                          {day:'numeric',month:'short',year:'numeric'})}
                        {p.source && ` · ${p.source}`}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize:24, fontWeight:700, color:sm.color, marginBottom:8 }}>
                    KES {Number(p.average_price).toLocaleString()}
                    <span style={{ fontSize:12, fontWeight:400, color:'#7A8C6E', marginLeft:6 }}>avg</span>
                  </div>
                  {/* Price range bar */}
                  <div style={{ marginBottom:6 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#7A8C6E', marginBottom:4 }}>
                      <span>KES {Number(p.min_price).toLocaleString()}</span>
                      <span>KES {Number(p.max_price).toLocaleString()}</span>
                    </div>
                    <div style={{ height:4, background:'#E8E0D0', borderRadius:4, overflow:'hidden' }}>
                      <div style={{
                        height:'100%', borderRadius:4,
                        background:`linear-gradient(90deg, ${sm.color}60, ${sm.color})`,
                        width: `${Math.min(100, ((Number(p.average_price) - Number(p.min_price)) /
                          (Number(p.max_price) - Number(p.min_price) || 1)) * 100)}%`,
                      }} />
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:16, fontSize:12, color:'#7A8C6E' }}>
                    <span>Min: <strong style={{ color:'#166534' }}>KES {Number(p.min_price).toLocaleString()}</strong></span>
                    <span>Max: <strong style={{ color:'#991B1B' }}>KES {Number(p.max_price).toLocaleString()}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

// ✅ Single clean default export — this is what App.tsx imports
export default PriceData;