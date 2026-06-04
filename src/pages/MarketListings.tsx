import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import {
  fetchAllListings,
  fetchSellerLocation,
  initiateMarketplacePurchase,
  MarketListing,
} from '../features/marketplace/marketplaceSlice';
import {
  Beef,
  PawPrint,
  Tag,
  ShoppingCart,
  Phone,
  MapPin,
  Map,
  CreditCard,
  X,
  BadgeDollarSign,
} from 'lucide-react';

const spIcon = (species: string) => {
  const s = species?.toLowerCase();

  switch (s) {
    case 'cattle':
    case 'cow':
      return <Beef size={56} color="#2D5016" />;

    case 'goat':
    case 'sheep':
    case 'camel':
    case 'donkey':
      return <PawPrint size={56} color="#2D5016" />;

    default:
      return <PawPrint size={56} color="#2D5016" />;
  }
};
const HS_META: Record<string,{color:string;bg:string}> = {
  GREEN:  {color:'#166534', bg:'#DCFCE7'},
  YELLOW: {color:'#854D0E', bg:'#FEF9C3'},
  RED:    {color:'#991B1B', bg:'#FEE2E2'},
};

const injectStyles = () => {
  if (document.getElementById('ap-mkt-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-mkt-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
    .ap-listing-card{background:#FFFEF9;border:1.5px solid #E8E0D0;border-radius:14px;overflow:hidden;
      transition:box-shadow .2s,transform .2s;animation:fadeUp .3s ease both;display:flex;flex-direction:column;}
    .ap-listing-card:hover{box-shadow:0 6px 24px rgba(45,80,22,.12);transform:translateY(-2px);border-color:#C8D8B0;}
    .ap-buy-btn:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
    .ap-contact-btn:hover{opacity:.9;}
    .live-dot{width:8px;height:8px;border-radius:50%;background:#16A34A;
      animation:pulse 1.5s infinite;display:inline-block;}
  `;
  document.head.appendChild(s);
};

const spin: React.CSSProperties = {
  width:14, height:14, border:'2px solid rgba(255,255,255,.3)',
  borderTop:'2px solid #fff', borderRadius:'50%',
  animation:'spin .8s linear infinite', display:'inline-block',
};

const MarketListings: React.FC = () => {
  const dispatch     = useDispatch<AppDispatch>();
  const userType     = useSelector((s: RootState) => s.auth.user_type);
  const { allListings, loading, sellerLocations, purchasing, purchaseResult } =
    useSelector((s: RootState) => s.marketplace);

  const isBuyer      = userType === 'BUYER';
  const isPastoralist = userType === 'PASTORALIST';

  // Track which listing the buyer has clicked "Buy" on (to show location + pay button)
  const [activeBuy, setActiveBuy] = useState<number | null>(null);

  useEffect(() => {
    injectStyles();
    dispatch(fetchAllListings());
  }, [dispatch]);

  const active = allListings.filter(l => l.status === 'ACTIVE');

  const handleBuyClick = (listing: MarketListing) => {
    // Toggle: if same card clicked again, close it
    if (activeBuy === listing.id) { setActiveBuy(null); return; }
    setActiveBuy(listing.id);
    // ✅ Immediately fetch seller location (Option A)
    dispatch(fetchSellerLocation(listing.id));
  };

  const handlePay = (listingId: number) => {
    dispatch(initiateMarketplacePurchase(listingId));
  };

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
        flexWrap:'wrap', gap:12, marginBottom:24 }}>
        <div>
          <h2 style={{ margin:'0 0 4px', fontSize:24, fontWeight:700, color:'#1B3A0F' }}>
            Marketplace
            <span style={{ marginLeft:10, fontSize:14, fontWeight:700,
              background:'#E8F5D0', color:'#2D5016',
              padding:'2px 12px', borderRadius:20, border:'1px solid #C8D8B0',
              verticalAlign:'middle' }}>
              {active.length} listing{active.length!==1?'s':''}
            </span>
          </h2>
          <p style={{ margin:0, fontSize:13, color:'#7A8C6E', fontStyle:'italic' }}>
            {isBuyer
              ? 'Click Buy on any animal to see the seller\'s location and pay via M-Pesa'
              : 'Browse livestock for sale across Kajiado County'}
          </p>
        </div>
        {/* Only pastoralists can sell */}
        {isPastoralist && (
          <Link to="/marketplace/add"
            style={{ display:'inline-flex', alignItems:'center', gap:8,
              background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
              color:'#E8F5D0', textDecoration:'none',
              padding:'10px 20px', borderRadius:10,
              fontSize:14, fontWeight:700, fontFamily:"'Georgia',serif" }}>
           <>
  <Tag size={18} />
  Sell Animal
</>
          </Link>
        )}
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {[1,2,3].map(i=>(
            <div key={i} style={{ height:320, background:'#E8E0D0', borderRadius:14, opacity:1-i*.2 }}/>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && active.length === 0 && (
        <div style={{ textAlign:'center', padding:'60px 20px', background:'#FFFEF9',
          borderRadius:16, border:'2px dashed #D4C9B0' }}>
          <div style={{ marginBottom:12 }}>
  <ShoppingCart size={48} color="#2D5016" strokeWidth={1.5} />
</div>
          <div style={{ fontSize:18, fontWeight:700, color:'#1B3A0F', marginBottom:6 }}>
            No active listings
          </div>
          <div style={{ fontSize:14, color:'#7A8C6E', fontStyle:'italic' }}>
            {isPastoralist ? 'Be the first to list an animal.' : 'Check back soon for new listings.'}
          </div>
        </div>
      )}

      {/* Listing grid */}
      {!loading && active.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {active.map((listing, i) => {
            const ad        = listing.animal_details;
            const hs        = (ad as any)?.health_status;
            const hsMeta    = hs ? (HS_META[hs] ?? HS_META.GREEN) : null;
            const isBuying  = activeBuy === listing.id;
            const sellerLoc = sellerLocations[listing.id];
            const isPaying  = purchasing === listing.id;
            const result    = purchaseResult[listing.id];

            return (
              <div key={listing.id} className="ap-listing-card"
                style={{ animationDelay:`${i*.04}s` }}>

                {/* Image */}
                <div style={{ height:160, background:'#F0F7E8',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:56, position:'relative', overflow:'hidden' }}>
                  {ad?.image
                    ? <img src={ad.image} alt={ad.tag_id}
                        style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                    : spIcon(ad?.species || '')}
                  <span style={{ position:'absolute', top:10, right:10,
                    background:'rgba(45,80,22,.85)', color:'#E8F5D0',
                    fontSize:11, fontWeight:700, padding:'3px 10px', borderRadius:12 }}>
                    ACTIVE
                  </span>
                  {hsMeta && (
                    <span style={{ position:'absolute', top:10, left:10,
                      background:hsMeta.bg, color:hsMeta.color,
                      fontSize:10, fontWeight:700, padding:'3px 8px', borderRadius:10 }}>
                      {hs}
                    </span>
                  )}
                </div>

                {/* Body */}
                <div style={{ padding:'16px 18px', flex:1,
                  display:'flex', flexDirection:'column', gap:8 }}>
                  <div>
                    <div style={{ fontSize:16, fontWeight:700, color:'#1B3A0F' }}>
                      {ad?.tag_id}
                      <span style={{ fontWeight:400, color:'#5A7A3E', fontSize:14 }}>
                        {' '}({ad?.species})
                      </span>
                    </div>
                    {(ad as any)?.breed && (
                      <div style={{ fontSize:12, color:'#7A8C6E' }}>
                        {(ad as any).breed}{(ad as any)?.colour ? ` · ${(ad as any).colour}` : ''}
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize:24, fontWeight:700, color:'#2D5016', lineHeight:1 }}>
                    KES {Number(listing.asking_price).toLocaleString()}
                  </div>

                  <div style={{ display:'flex', flexDirection:'column', gap:3, fontSize:13, color:'#5A7A3E' }}>
                    <div style={{display:'flex',alignItems:'center',gap:6}}>
  <PawPrint size={14} />
  {listing.seller_name || 'Seller'}
</div>
                    {listing.seller_phone && (
                      <a href={`tel:${listing.seller_phone}`}
                        style={{ color:'#5A7A3E', textDecoration:'none' ,display:'inline-flex',
alignItems:'center',
gap:6,}}>
                      <>
  <Phone size={14} />
  {listing.seller_phone}
</>
                      </a>
                    )}
                  </div>

                  {/* ✅ BUYER: Buy button — triggers seller location + payment flow */}
                  {isBuyer && (
                    <div style={{ marginTop:'auto', display:'flex', flexDirection:'column', gap:8 }}>
                      <button className="ap-buy-btn"
                        onClick={() => handleBuyClick(listing)}
                        style={{ padding:'10px 16px',
                          background: isBuying
                            ? 'linear-gradient(135deg,#5B21B6,#7C3AED)'
                            : 'linear-gradient(135deg,#2D5016,#3B6B1A)',
                          color:'#fff', border:'none', borderRadius:9,
                          cursor:'pointer', fontSize:14, fontWeight:700,
                          fontFamily:"'Georgia',serif",
                          transition:'opacity .2s,transform .15s',
                          display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                       {isBuying ? (
  <>
    <X size={16} />
    Cancel
  </>
) : (
  <>
    <ShoppingCart size={16} />
    Buy This Animal
  </>
)}
                      </button>

                      {/* ✅ Seller location panel — shown immediately on Buy click */}
                      {isBuying && (
                        <div style={{ background:'#EDE9FE', border:'1px solid #C4B5FD',
                          borderRadius:10, padding:'14px 16px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                            <span className="live-dot" />
                            <span style={{ fontSize:12, fontWeight:700, color:'#5B21B6' }}>
                              Seller Location
                            </span>
                          </div>

                          {!sellerLoc && (
                            <div style={{ fontSize:13, color:'#7A8C6E',
                              fontStyle:'italic', marginBottom:10 }}>
                              Loading seller location…
                            </div>
                          )}

                          {sellerLoc && (
                            <>
                              <div style={{ fontSize:13, color:'#4C1D95', marginBottom:10 }}>
                                <div style={{display:'inline-flex',alignItems:'center',gap:6}}>
  <PawPrint size={14} />
  {sellerLoc.seller_name}
</div>
                                {sellerLoc.seller_phone && (
                                  <> · <a href={`tel:${sellerLoc.seller_phone}`}
                                    style={{ color:'#5B21B6', fontWeight:700,display:'inline-flex',
alignItems:'center',
gap:4, }}>
                                  <>
  <Phone size={13} />
  Call
</>
                                  </a></>
                                )}
                                <br/>
                               <div style={{display:'flex',alignItems:'center',gap:6}}>
  <MapPin size={14} />
  {sellerLoc.lat.toFixed(5)}, {sellerLoc.lng.toFixed(5)}
</div>
                                {sellerLoc.location_name && (
                                  <><br/><span style={{ color:'#6B7280' }}>{sellerLoc.location_name}</span></>
                                )}
                              </div>
                              <a href={`https://www.google.com/maps?q=${sellerLoc.lat},${sellerLoc.lng}`}
                                target="_blank" rel="noopener noreferrer"
                                style={{ display:'inline-flex', alignItems:'center', gap:6,
                                  padding:'7px 14px', background:'#5B21B6',
                                  color:'#fff', borderRadius:8, textDecoration:'none',
                                  fontSize:12, fontWeight:700, fontFamily:"'Georgia',serif",
                                  marginBottom:10 }}>
                              <>
  <Map size={14} />
  Open in Google Maps
</>
                              </a>
                            </>
                          )}

                          {/* ✅ Payment result */}
                          {result && (
                            <div style={{
                              background: result.includes('failed') || result.includes('Failed')
                                ? '#FEE2E2' : '#DCFCE7',
                              border: `1px solid ${result.includes('failed') || result.includes('Failed')
                                ? '#FCA5A5' : '#86EFAC'}`,
                              borderRadius:8, padding:'10px 12px',
                              fontSize:13,
                              color: result.includes('failed') || result.includes('Failed')
                                ? '#991B1B' : '#166534',
                              marginBottom:8,
                            }}>
                              {result}
                            </div>
                          )}

                          {/* ✅ Pay button */}
                          {!result?.includes('sent') && (
                            <button className="ap-buy-btn"
                              onClick={() => handlePay(listing.id)}
                              disabled={isPaying}
                              style={{ width:'100%', padding:'11px 16px',
                                background:'linear-gradient(135deg,#1E40AF,#1D4ED8)',
                                color:'#fff', border:'none', borderRadius:9,
                                cursor:isPaying?'not-allowed':'pointer',
                                fontSize:14, fontWeight:700,
                                fontFamily:"'Georgia',serif",
                                opacity:isPaying?0.7:1,
                                display:'flex', alignItems:'center',
                                justifyContent:'center', gap:8,
                                transition:'opacity .2s,transform .15s' }}>
                              {isPaying
                                ? <><span style={spin}/>Processing…</>
                                : (
  <>
    <CreditCard size={16} />
    Pay KES {Number(listing.asking_price).toLocaleString()} via M-Pesa
  </>
)}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* PASTORALIST: Contact seller button */}
                  {!isBuyer && listing.seller_phone && (
                    <a href={`tel:${listing.seller_phone}`}
                      className="ap-contact-btn"
                      style={{ marginTop:'auto', display:'flex',
                        alignItems:'center', justifyContent:'center', gap:8,
                        padding:'10px', background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                        color:'#E8F5D0', borderRadius:9, textDecoration:'none',
                        fontSize:14, fontWeight:700, fontFamily:"'Georgia',serif",
                        transition:'opacity .2s' }}>
                    <>
  <Phone size={16} />
  Contact Seller
</>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarketListings;