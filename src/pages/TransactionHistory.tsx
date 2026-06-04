import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import { fetchTransactions } from '../features/marketplace/marketplaceSlice';
import {
  ShoppingCart,
  Truck,
  Syringe,
  PawPrint,
  CreditCard,
  CheckCircle2,
  Clock3,
  Wallet,
} from 'lucide-react';

// ─── Type meta ────────────────────────────────────────────────────────────────
const TYPE_META: Record<string,{
  icon: React.ReactNode;
  label:string;
  color:string;
  bg:string;
}> = {
  MARKETPLACE: {
    icon:<ShoppingCart size={24} />,
    label:'Animal Purchase',
    color:'#2D5016',
    bg:'#E8F5D0'
  },
  TRANSPORT: {
    icon:<Truck size={24} />,
    label:'Transport Payment',
    color:'#7D4600',
    bg:'#FDEBD0'
  },
  VET: {
    icon:<Syringe size={24} />,
    label:'Veterinary Payment',
    color:'#1A5276',
    bg:'#D6EAF8'
  },
};

const SPECIES_ICON: Record<string,React.ReactNode> = {
  CATTLE:<PawPrint size={28} />,
  cattle:<PawPrint size={28} />,
  GOAT:<PawPrint size={28} />,
  goat:<PawPrint size={28} />,
  SHEEP:<PawPrint size={28} />,
  sheep:<PawPrint size={28} />,
};

const injectStyles = () => {
  if (document.getElementById('ap-tx-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-tx-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    .ap-tx-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:12px;
      padding:18px 20px;animation:fadeUp .3s ease both;transition:box-shadow .15s;}
    .ap-tx-card:hover{box-shadow:0 3px 14px rgba(45,80,22,.09);}
  `;
  document.head.appendChild(s);
};

// ─── Role-specific config ─────────────────────────────────────────────────────
const ROLE_CONFIG: Record<string,{
  title: string;
  subtitle: string;
  amountLabel: string;
  amountColor: string;
}> = {
  PASTORALIST: {
    title:        'My Payments',
    subtitle:     'All payments you have made — vet visits, transport trips, and livestock sales',
    amountLabel:  'Total Paid / Received',
    amountColor:  '#2D5016',
  },
  BUYER: {
    title:        'My Purchases',
    subtitle:     'Animals you have purchased via M-Pesa',
    amountLabel:  'Total Spent',
    amountColor:  '#2D5016',
  },
  VET: {
    title:        'Veterinary Earnings',
    subtitle:     'Payments received for vet visits completed',
    amountLabel:  'Total Earned',
    amountColor:  '#1A5276',
  },
  TRANSPORTER: {
    title:        'Transport Earnings',
    subtitle:     'Payments received for transport trips completed',
    amountLabel:  'Total Earned',
    amountColor:  '#7D4600',
  },
  ADMIN: {
    title:        'Transaction History',
    subtitle:     'All platform transactions across all roles',
    amountLabel:  'Total Volume',
    amountColor:  '#1A1A1A',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
const TransactionHistory: React.FC = () => {
  const dispatch   = useDispatch<AppDispatch>();
  const userType   = useSelector((s: RootState) => s.auth.user_type);
  const { transactions, loading } = useSelector((s: RootState) => s.marketplace);

  const role   = (userType || 'PASTORALIST').toUpperCase();
  const config = ROLE_CONFIG[role] ?? ROLE_CONFIG.PASTORALIST;

  useEffect(() => { injectStyles(); dispatch(fetchTransactions()); }, [dispatch]);

  const total      = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  const completed  = transactions.filter(t => t.is_completed).length;
  const pending    = transactions.filter(t => !t.is_completed).length;

  // Buyer: grid of purchased animals
  const purchases  = transactions.filter(t =>
    (t as any).transaction_type === 'MARKETPLACE' && t.is_completed
  );

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
          {config.title}
          <span style={{ marginLeft:10, fontSize:14, fontWeight:700,
            background:'#E8F5D0', color:'#2D5016',
            padding:'2px 12px', borderRadius:20, border:'1px solid #C8D8B0',
            verticalAlign:'middle' }}>
            {transactions.length} total
          </span>
        </h2>
        <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
          {config.subtitle}
        </p>
      </div>

      {/* Summary pills */}
      {transactions.length > 0 && (
        <div style={{ display:'flex', gap:12, marginBottom:24, flexWrap:'wrap' }}>
          {[
  {
    icon:<Wallet size={20} />,
    label: config.amountLabel,
    val: `KES ${total.toLocaleString()}`,
    color: config.amountColor
  },
  {
    icon:<CheckCircle2 size={20} />,
    label:'Completed',
    val: String(completed),
    color:'#166534'
  },
  {
    icon:<Clock3 size={20} />,
    label:'Pending',
    val: String(pending),
    color:'#854D0E'
  },
].map(p => (
            <div key={p.label} style={{ display:'flex', alignItems:'center', gap:10,
              padding:'10px 18px', borderRadius:10,
              border:'1.5px solid #E8E0D0', background:'#FFFEF9',
              fontFamily:"'Georgia',serif" }}>
              <span style={{
  display:'flex',
  alignItems:'center',
  justifyContent:'center',
  color:p.color
}}>
  {p.icon}
</span>
              <div>
                <div style={{ fontSize:16, fontWeight:700, color:p.color, lineHeight:1 }}>
                  {p.val}
                </div>
                <div style={{ fontSize:11, color:'#7A8C6E' }}>{p.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ✅ BUYER: Animal purchases grid */}
      {role === 'BUYER' && purchases.length > 0 && (
        <>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
            <span style={{ fontSize:11, fontWeight:700, color:'#2D5016',
              textTransform:'uppercase', letterSpacing:'1.5px' }}>
             <div style={{ display:'flex', alignItems:'center', gap:6 }}>
  <PawPrint size={14} />
  Animals Purchased
</div>
            </span>
            <div style={{ flex:1, height:1.5, background:'#C8D8B0', borderRadius:2 }} />
          </div>
          <div style={{ display:'grid',
            gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',
            gap:12, marginBottom:28 }}>
            {purchases.map((tx, i) => {
              const ld  = (tx as any).listing_details;
              const ad  = ld?.animal_details;
              const sp  = ad?.species?.toUpperCase() || '';
             const spi = SPECIES_ICON[sp] ?? <PawPrint size={28} />;
              return (
                <div key={tx.id} className="ap-tx-card"
                  style={{ animationDelay:`${i*.04}s`,
                    borderLeft:'4px solid #86EFAC',
                    display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:52, height:52, borderRadius:12,
                    background:'#F0F7E8', display:'flex', alignItems:'center',
                    justifyContent:'center', fontSize:28, flexShrink:0, overflow:'hidden' }}>
                    {ad?.image
                      ? <img src={ad.image} alt={ad.tag_id}
                          style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                      : spi}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:14, fontWeight:700, color:'#1B3A0F' }}>
                      {ad?.tag_id || `Listing #${tx.listing}`}
                    </div>
                    <div style={{ fontSize:12, color:'#5A7A3E' }}>
                      {ad?.species}{ad?.breed ? ` · ${ad.breed}` : ''}
                    </div>
                    <div style={{ fontSize:14, fontWeight:700, color:'#2D5016', marginTop:3 }}>
                      KES {Number(tx.amount).toLocaleString()}
                    </div>
                    {tx.mpesa_receipt && (
                      <div style={{ fontSize:11, color:'#9AA88A', marginTop:2 }}>
                        {tx.mpesa_receipt}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize:10, fontWeight:700, padding:'3px 8px',
                    borderRadius:10, background:'#DCFCE7', color:'#166534',
                    whiteSpace:'nowrap' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:4 }}>
  <CheckCircle2 size={12} />
  Owned
</div>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── All records list ── */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
        <span style={{ fontSize:11, fontWeight:700, color:'#5A7A3E',
          textTransform:'uppercase', letterSpacing:'1.5px' }}>
          All Records
        </span>
        <div style={{ flex:1, height:1.5, background:'#D4C9B0', borderRadius:2 }} />
      </div>

      {loading && [1,2,3].map(i => (
        <div key={i} style={{ height:80, background:'#E8E0D0',
          borderRadius:12, marginBottom:10, opacity:1-i*.2 }} />
      ))}

      {!loading && transactions.length === 0 && (
        <div style={{ textAlign:'center', padding:'60px 20px', background:'#FFFEF9',
          borderRadius:16, border:'2px dashed #D4C9B0' }}>
         <div style={{
  display:'flex',
  justifyContent:'center',
  marginBottom:12,
  color:'#5A7A3E'
}}>
  <CreditCard size={48} />
</div>
          <div style={{ fontSize:16, color:'#7A8C6E', fontStyle:'italic' }}>
            {role === 'BUYER'
              ? 'No purchases yet. Browse the marketplace!'
              : role === 'VET'
                ? 'No vet payments received yet'
                : role === 'TRANSPORTER'
                  ? 'No transport payments received yet'
                  : 'No transactions yet'}
          </div>
        </div>
      )}

      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {transactions.map((tx, i) => {
          const txType = (tx as any).transaction_type || 'MARKETPLACE';
          const tm     = TYPE_META[txType] ?? TYPE_META.MARKETPLACE;
          const isDone = tx.is_completed;

          // Determine description line based on transaction type
          const ld  = (tx as any).listing_details;
          const ad  = ld?.animal_details;

          let descLine = '';
          if (txType === 'MARKETPLACE') {
            descLine = ad?.tag_id ? `${ad.tag_id} (${ad.species})` : `Listing #${tx.listing}`;
          } else if (txType === 'TRANSPORT') {
            descLine = (tx as any).destination_name
              ? `Transport → ${(tx as any).destination_name}`
              : 'Transport trip';
          } else if (txType === 'VET') {
            descLine = (tx as any).destination_name || 'Vet visit';
          }

          // Who is who
          const buyerName  = (tx as any).buyer_name  || 'Payer';
          const sellerName = (tx as any).seller_name || 'Payee';

          // ✅ Show direction: "Paid by X" for vet/transporter; "Paid to X" for pastoralist
          let partyLine = '';
          if (role === 'VET' || role === 'TRANSPORTER') {
            partyLine = `Paid by: ${buyerName}`;
          } else if (role === 'PASTORALIST') {
            if (txType === 'MARKETPLACE') {
              partyLine = `Buyer: ${buyerName}`;
            } else {
              partyLine = `Paid to: ${sellerName}`;
            }
          } else if (role === 'BUYER') {
            partyLine = `Seller: ${sellerName}`;
          } else {
            partyLine = `${buyerName} → ${sellerName}`;
          }

          return (
            <div key={tx.id} className="ap-tx-card"
              style={{ animationDelay:`${i*.04}s`,
                borderLeft:`4px solid ${isDone ? '#86EFAC' : '#FDE047'}` }}>
              <div style={{ display:'flex', alignItems:'flex-start',
                justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>

                {/* Left: icon + details */}
                <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:48, height:48, borderRadius:10, background:tm.bg,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:24, flexShrink:0 }}>
                    {tm.icon}
                  </div>
                  <div>
                    <div style={{ display:'flex', alignItems:'center', gap:10,
                      flexWrap:'wrap', marginBottom:3 }}>
                      <span style={{ fontSize:14, fontWeight:700, color:'#1B3A0F' }}>
                        {tm.label}
                      </span>
                      <span style={{ fontSize:11, fontWeight:700, padding:'2px 10px',
                        borderRadius:12,
                        background: isDone ? '#DCFCE7' : '#FEF9C3',
                        color:      isDone ? '#166534' : '#854D0E',
                        border: `1px solid ${isDone ? '#86EFAC' : '#FDE047'}` }}>
                        <div style={{ display:'flex', alignItems:'center', gap:4 }}>
  {isDone ? (
    <>
      <CheckCircle2 size={12} />
      Completed
    </>
  ) : (
    <>
      <Clock3 size={12} />
      Pending
    </>
  )}
</div>
                      </span>
                    </div>

                    {/* Description */}
                    {descLine && (
                      <div style={{ fontSize:12, color:'#5A7A3E', marginBottom:2 }}>
                        {descLine}
                      </div>
                    )}

                    {/* Party info */}
                    <div style={{ fontSize:12, color:'#7A8C6E' }}>
                      {partyLine}
                    </div>

                    {/* Receipt */}
                    {tx.mpesa_receipt && (
                      <div style={{ fontSize:11, color:'#7A8C6E', marginTop:3 }}>
                        Receipt:{' '}
                        <span style={{ fontWeight:700, color:'#2D5016' }}>
                          {tx.mpesa_receipt}
                        </span>
                      </div>
                    )}

                    {/* Pending note */}
                    {!isDone && (
                      <div style={{ fontSize:11, color:'#854D0E',
                        fontStyle:'italic', marginTop:3 }}>
                        Awaiting M-Pesa confirmation from Safaricom
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: amount + date */}
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:22, fontWeight:700, color: tm.color }}>
                    KES {Number(tx.amount).toLocaleString()}
                  </div>
                  <div style={{ fontSize:11, color:'#9AA88A', marginTop:2 }}>
                    {new Date(tx.transaction_date).toLocaleDateString('en-KE',
                      {day:'numeric', month:'short', year:'numeric'})}
                  </div>
                  <div style={{ fontSize:11, color:'#9AA88A', marginTop:1 }}>
                    {new Date(tx.transaction_date).toLocaleTimeString('en-KE',
                      {hour:'2-digit', minute:'2-digit'})}
                  </div>
                  <div style={{ fontSize:10, color:'#BBBBBB', marginTop:1 }}>
                    ID #{tx.id}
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

export default TransactionHistory;