import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  BadgeDollarSign,
  ClipboardList,
  CheckCircle2,
  Circle,
  Plus,
  PawPrint,
  Beef,
  
 
  
} from 'lucide-react';

import { AppDispatch, RootState } from '../app/store';
import { fetchMyListings } from '../features/marketplace/marketplaceSlice';

const STATUS_META: Record<string,{label:string;color:string;bg:string;border:string}> = {
  ACTIVE:    {label:'Active',    color:'#166534', bg:'#DCFCE7', border:'#86EFAC'},
  SOLD:      {label:'Sold',      color:'#1E40AF', bg:'#DBEAFE', border:'#93C5FD'},
  WITHDRAWN: {label:'Withdrawn', color:'#6B7280', bg:'#F3F4F6', border:'#D1D5DB'},
};

const SPECIES_ICON: Record<string, React.ReactNode> = {
  cattle: <Beef size={26} />,
  cow:    <Beef size={26} />,
  goat:   <Beef size={26} />,
  sheep:  <Beef size={26} />,
  
  
};

const spIcon = (s:string) =>
  SPECIES_ICON[s?.toLowerCase()] ?? <PawPrint size={24} />;

const injectStyles = () => {
  if (document.getElementById('ap-mylistings-styles')) return;

  const s = document.createElement('style');
  s.id = 'ap-mylistings-styles';

  s.textContent = `
    @keyframes fadeUp{
      from{opacity:0;transform:translateY(12px)}
      to{opacity:1;transform:translateY(0)}
    }

    .ap-my-card{
      background:#FFFEF9;
      border:1.5px solid #E8E0D0;
      border-radius:12px;
      padding:18px 20px;
      display:flex;
      align-items:center;
      gap:16px;
      animation:fadeUp .3s ease both;
      transition:box-shadow .18s,transform .18s;
    }

    .ap-my-card:hover{
      box-shadow:0 4px 16px rgba(45,80,22,.1);
      transform:translateY(-1px);
    }
  `;

  document.head.appendChild(s);
};

const MyListings: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { myListings, loading } = useSelector(
    (s: RootState) => s.marketplace
  );

  useEffect(() => {
    injectStyles();
    dispatch(fetchMyListings());
  }, [dispatch]);

  const active = myListings.filter(l => l.status === 'ACTIVE').length;
  const sold   = myListings.filter(l => l.status === 'SOLD').length;

  return (
    <div style={{ fontFamily:"'Georgia','Times New Roman',serif" }}>

      {/* Header */}
      <div
        style={{
          display:'flex',
          alignItems:'center',
          justifyContent:'space-between',
          flexWrap:'wrap',
          gap:12,
          marginBottom:24,
        }}
      >
        <div>
          <h2
            style={{
              margin:'0 0 4px',
              fontSize:24,
              fontWeight:700,
              color:'#1B3A0F',
            }}
          >
            My Listings

            <span
              style={{
                marginLeft:10,
                fontSize:14,
                fontWeight:700,
                background:'#E8F5D0',
                color:'#2D5016',
                padding:'2px 12px',
                borderRadius:20,
                border:'1px solid #C8D8B0',
                verticalAlign:'middle',
              }}
            >
              {myListings.length} total
            </span>
          </h2>

          <p
            style={{
              margin:0,
              fontSize:13,
              color:'#7A8C6E',
              fontStyle:'italic',
            }}
          >
            Animals you have listed for sale
          </p>
        </div>

        <Link
          to="/marketplace/add"
          style={{
            display:'inline-flex',
            alignItems:'center',
            gap:8,
            background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
            color:'#E8F5D0',
            textDecoration:'none',
            padding:'10px 20px',
            borderRadius:10,
            fontSize:14,
            fontWeight:700,
            fontFamily:"'Georgia',serif",
          }}
        >
          <Plus size={18} />
          Sell New Animal
        </Link>
      </div>

      {/* Stat pills */}
      {myListings.length > 0 && (
        <div
          style={{
            display:'flex',
            gap:12,
            marginBottom:24,
            flexWrap:'wrap',
          }}
        >
          {[
            {
              icon:<ClipboardList size={20} />,
              label:'Total',
              val:myListings.length,
            },
            {
              icon:<Circle size={20} fill="#16A34A" color="#16A34A" />,
              label:'Active',
              val:active,
            },
            {
              icon:<CheckCircle2 size={20} />,
              label:'Sold',
              val:sold,
            },
          ].map(p => (
            <div
              key={p.label}
              style={{
                display:'flex',
                alignItems:'center',
                gap:10,
                padding:'10px 18px',
                borderRadius:10,
                border:'1.5px solid #E8E0D0',
                background:'#FFFEF9',
                fontFamily:"'Georgia',serif",
              }}
            >
              <span>{p.icon}</span>

              <div>
                <div
                  style={{
                    fontSize:18,
                    fontWeight:700,
                    color:'#1B3A0F',
                    lineHeight:1,
                  }}
                >
                  {p.val}
                </div>

                <div
                  style={{
                    fontSize:11,
                    color:'#7A8C6E',
                  }}
                >
                  {p.label}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Section label */}
      <div
        style={{
          display:'flex',
          alignItems:'center',
          gap:12,
          marginBottom:16,
        }}
      >
        <span
          style={{
            fontSize:11,
            fontWeight:700,
            color:'#5A7A3E',
            textTransform:'uppercase',
            letterSpacing:'1.5px',
          }}
        >
          Your Listings
        </span>

        <div
          style={{
            flex:1,
            height:1.5,
            background:'#D4C9B0',
            borderRadius:2,
          }}
        />
      </div>

      {loading ? (
        [1,2,3].map(i => (
          <div
            key={i}
            style={{
              height:80,
              background:'#E8E0D0',
              borderRadius:12,
              marginBottom:12,
              opacity:1 - i * .2,
            }}
          />
        ))
      ) : myListings.length === 0 ? (

        /* Empty state */
        <div
          style={{
            textAlign:'center',
            padding:'60px 20px',
            background:'#FFFEF9',
            borderRadius:16,
            border:'2px dashed #D4C9B0',
          }}
        >
          <div style={{ marginBottom:12 }}>
            <BadgeDollarSign size={48} color="#2D5016" />
          </div>

          <div
            style={{
              fontSize:18,
              fontWeight:700,
              color:'#1B3A0F',
              marginBottom:6,
            }}
          >
            No listings yet
          </div>

          <div
            style={{
              fontSize:14,
              color:'#7A8C6E',
              fontStyle:'italic',
              marginBottom:24,
            }}
          >
            List an animal from your herd to start selling.
          </div>

          <Link
            to="/marketplace/add"
            style={{
              display:'inline-flex',
              alignItems:'center',
              gap:8,
              background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
              color:'#E8F5D0',
              textDecoration:'none',
              padding:'11px 24px',
              borderRadius:10,
              fontSize:14,
              fontWeight:700,
              fontFamily:"'Georgia',serif",
            }}
          >
            <Plus size={18} />
            List First Animal
          </Link>
        </div>

      ) : (

        /* Listings */
        <div
          style={{
            display:'flex',
            flexDirection:'column',
            gap:10,
          }}
        >
          {myListings.map((listing, i) => {
            const sm = STATUS_META[listing.status] ?? STATUS_META.WITHDRAWN;

            return (
              <div
                key={listing.id}
                className="ap-my-card"
                style={{
                  animationDelay:`${i * .04}s`,
                  borderLeft:`4px solid ${sm.border}`,
                }}
              >
                <div
                  style={{
                    width:48,
                    height:48,
                    borderRadius:12,
                    background:'#F0F7E8',
                    display:'flex',
                    alignItems:'center',
                    justifyContent:'center',
                    flexShrink:0,
                    color:'#2D5016',
                  }}
                >
                  {listing.animal_details
                    ? spIcon(listing.animal_details.species)
                    : <PawPrint size={24} />}
                </div>

                <div style={{ flex:1, minWidth:0 }}>
                  <div
                    style={{
                      display:'flex',
                      alignItems:'center',
                      gap:10,
                      flexWrap:'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize:15,
                        fontWeight:700,
                        color:'#1B3A0F',
                      }}
                    >
                      {listing.animal_details?.tag_id ||
                        `Animal #${listing.animal}`}
                    </span>

                    <span
                      style={{
                        fontSize:11,
                        fontWeight:700,
                        padding:'2px 10px',
                        borderRadius:12,
                        background:sm.bg,
                        color:sm.color,
                        border:`1px solid ${sm.border}`,
                      }}
                    >
                      {sm.label}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize:13,
                      color:'#5A7A3E',
                      marginTop:2,
                    }}
                  >
                    {listing.animal_details?.species}
                    {' · '}
                    Listed{' '}
                    {listing.listed_date
                      ? new Date(listing.listed_date).toLocaleDateString(
                          'en-KE',
                          {
                            day:'numeric',
                            month:'short',
                            year:'numeric',
                          }
                        )
                      : '—'}
                  </div>
                </div>

                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div
                    style={{
                      fontSize:18,
                      fontWeight:700,
                      color:'#2D5016',
                    }}
                  >
                    KES {listing.asking_price?.toLocaleString()}
                  </div>

                  {listing.status === 'ACTIVE' && (
                    <div
                      style={{
                        fontSize:12,
                        color:'#A8D060',
                        marginTop:2,
                      }}
                    >
                      Visible to buyers
                    </div>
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

export default MyListings;