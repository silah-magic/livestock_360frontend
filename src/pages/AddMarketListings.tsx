import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { createListing } from '../features/marketplace/marketplaceSlice';
import { fetchLivestock } from '../features/livestock/livestockSlice';
import {
  Tag,
  PawPrint,
  BadgeCheck,
} from 'lucide-react';

const SPECIES_ICON: Record<string, React.ReactNode> = {
  cattle: <PawPrint size={22} />,
  cow: <PawPrint size={22} />,
  goat: <PawPrint size={22} />,
  sheep: <PawPrint size={22} />,
};

const spIcon = (s: string) =>
  SPECIES_ICON[s?.toLowerCase()] ?? <PawPrint size={22} />;

const HS_COLOR: Record<string,string> = {GREEN:'#166534',YELLOW:'#854D0E',RED:'#991B1B'};
const HS_BG:    Record<string,string> = {GREEN:'#DCFCE7',YELLOW:'#FEF9C3',RED:'#FEE2E2'};

const injectStyles = () => {
  if (document.getElementById('ap-addlisting-styles')) return;
  const s = document.createElement('style');
  s.id = 'ap-addlisting-styles';
  s.textContent = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .ap-al-input{width:100%;padding:12px 14px;border:2px solid #D4C9B0;border-radius:8px;
      font-size:15px;color:#1A1A0F;background:#FFFEF9;outline:none;
      transition:border-color .2s,box-shadow .2s;box-sizing:border-box;font-family:'Georgia',serif;}
    .ap-al-input:focus{border-color:#3B6B1A;box-shadow:0 0 0 3px rgba(59,107,26,.13);}
    .ap-animal-sel{display:flex;align-items:center;gap:14px;padding:14px 16px;
      border:2px solid #D4C9B0;border-radius:10px;cursor:pointer;
      background:#FFFEF9;transition:all .15s;font-family:'Georgia',serif;}
    .ap-animal-sel:hover{border-color:#3B6B1A;background:#F0F7E8;}
    .ap-animal-sel.sel{border-color:#2D5016;background:#E8F5D0;}
    .ap-submit:hover:not(:disabled){opacity:.9;transform:translateY(-1px);}
  `;
  document.head.appendChild(s);
};

const S: Record<string,React.CSSProperties> = {
  page:   {fontFamily:"'Georgia','Times New Roman',serif"},
  card:   {background:'#FFFEF9',border:'1.5px solid #E8E0D0',borderRadius:14,padding:'32px 36px',animation:'fadeUp .35s ease both',maxWidth:620},
  h2:     {fontSize:22,fontWeight:700,color:'#1B3A0F',margin:'0 0 4px'},
  sub:    {fontSize:13,color:'#7A8C6E',fontStyle:'italic',margin:'0 0 28px'},
  sec:    {marginBottom:24},
  stitle: {fontSize:10,fontWeight:700,textTransform:'uppercase' as const,letterSpacing:'1.5px',color:'#5A7A3E',marginBottom:14,paddingBottom:8,borderBottom:'1.5px solid #D4C9B0'},
  lbl:    {display:'block',fontSize:12,fontWeight:600,color:'#2D4A1E',marginBottom:6,textTransform:'uppercase' as const,letterSpacing:'0.4px'},
  ferr:   {fontSize:12,color:'#DC2626',marginTop:4,display:'block'},
  errbox: {background:'#FEF2F2',border:'1px solid #FECACA',borderLeft:'4px solid #DC2626',borderRadius:8,padding:'12px 16px',marginBottom:20,color:'#991B1B',fontSize:14},
  spin:   {width:16,height:16,border:'2px solid rgba(232,245,208,.3)',borderTop:'2px solid #E8F5D0',borderRadius:'50%',animation:'spin .8s linear infinite',display:'inline-block'},
};

const AddMarketListing: React.FC = () => {
  const dispatch   = useDispatch<AppDispatch>();
  const navigate   = useNavigate();
  const { animals, loading: animalsLoading } = useSelector((s: RootState) => s.livestock);

  const [animalId,    setAnimalId]    = useState('');
  const [askingPrice, setAskingPrice] = useState('');
  const [submitting,  setSub]         = useState(false);
  const [serverErr,   setErr]         = useState('');
  const [errs,        setErrs]        = useState<Record<string,string>>({});

  useEffect(() => { injectStyles(); dispatch(fetchLivestock()); }, [dispatch]);

  // Only show animals not already listed
  const available = animals.filter(a => a.health_status !== undefined);

  const validate = () => {
    const e: Record<string,string> = {};
    if (!animalId)            e.animal       = 'Please select an animal';
    if (!askingPrice||parseFloat(askingPrice)<=0) e.price = 'Enter a valid asking price';
    setErrs(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!validate()) return;
    setSub(true);
    try {
      await dispatch(createListing({ animal:parseInt(animalId), asking_price:parseFloat(askingPrice) })).unwrap();
      navigate('/my-listings');
    } catch (err:any) {
      setErr(err?.message||'Could not create listing. Please try again.');
    } finally { setSub(false); }
  };

  const selectedAnimal = animals.find(a=>String(a.id)===animalId);

  return (
    <div style={S.page}>
      <div style={{marginBottom:20,fontSize:13,color:'#7A8C6E'}}>
        <Link
  to="/my-listings"
  style={{
    color:'#2D5016',
    textDecoration:'none',
    fontWeight:600,
    display:'inline-flex',
    alignItems:'center',
    gap:6
  }}
>
  <Tag size={16} />
  My Listings
</Link>
        {' / Sell Animal'}
      </div>

      <div style={S.card}>
        <h2 style={S.h2}>List Animal for Sale</h2>
        <p style={S.sub}>Choose an animal from your herd and set your asking price.</p>

        {serverErr && <div style={S.errbox}><strong>Could not create listing</strong><br/>{serverErr}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Animal picker */}
          <div style={S.sec}>
            <div style={S.stitle}>Select Animal *</div>
            {animalsLoading ? (
              <div style={{color:'#5A7A3E',fontSize:13,fontFamily:"'Georgia',serif",padding:12}}>Loading your animals…</div>
            ) : available.length === 0 ? (
              <div style={{padding:'20px',textAlign:'center',background:'#F5F0E8',borderRadius:10,
                color:'#7A8C6E',fontSize:13,fontStyle:'italic',fontFamily:"'Georgia',serif"}}>
                No animals registered.{' '}
                <div style={{ display:'inline-flex', alignItems:'center', gap:6 }}>
  <Tag size={14} />
  Add one first
</div>
              </div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                {available.map(a=>(
                  <div key={a.id} className={`ap-animal-sel${animalId===String(a.id)?' sel':''}`}
                    onClick={()=>{setAnimalId(String(a.id));setErrs(p=>({...p,animal:''}));}}>
                    <div style={{width:44,height:44,borderRadius:10,background:'#F0F7E8',
                      display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0}}>
                      {spIcon(a.species)}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:15,fontWeight:700,color:'#1B3A0F'}}>{a.tag_id}</div>
                      <div style={{fontSize:13,color:'#5A7A3E'}}>{a.species}{a.breed?` · ${a.breed}`:''}</div>
                    </div>
                    <span style={{fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:12,
                      background:HS_BG[a.health_status]??'#F5F0E8',color:HS_COLOR[a.health_status]??'#5A7A3E'}}>
                      {a.health_status}
                    </span>
                    {animalId===String(a.id) && (
  <BadgeCheck size={20} color="#2D5016" />
)}
                  </div>
                ))}
              </div>
            )}
            {errs.animal && <span style={S.ferr}>{errs.animal}</span>}
          </div>

          {/* Price */}
          <div style={S.sec}>
            <div style={S.stitle}>Asking Price *</div>
            <div style={{position:'relative'}}>
              <div style={{position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',
                fontSize:14,fontWeight:700,color:'#5A7A3E',fontFamily:"'Georgia',serif",pointerEvents:'none'}}>
                KES
              </div>
              <input className={`ap-al-input${errs.price?' err':''}`}
                type="number" step="100" min="1" value={askingPrice}
                onChange={e=>{setAskingPrice(e.target.value);setErrs(p=>({...p,price:''}));}}
                placeholder="0" disabled={submitting}
                style={{paddingLeft:52}}/>
            </div>
            {errs.price && <span style={S.ferr}>{errs.price}</span>}
            {askingPrice && parseFloat(askingPrice)>0 && (
              <div style={{marginTop:8,fontSize:13,color:'#5A7A3E',fontFamily:"'Georgia',serif"}}>
                Listing price: <strong>KES {parseFloat(askingPrice).toLocaleString()}</strong>
              </div>
            )}
          </div>

          {/* Preview */}
          {selectedAnimal && askingPrice && (
            <div style={{background:'#F0F7E8',border:'1.5px solid #C8D8B0',borderRadius:12,
              padding:'14px 18px',marginBottom:20}}>
              <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'1.5px',
                color:'#5A7A3E',marginBottom:10}}>Listing Preview</div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
               <div
  style={{
    width:50,
    height:50,
    borderRadius:12,
    background:'#E8F5D0',
    display:'flex',
    alignItems:'center',
    justifyContent:'center',
    color:'#2D5016'
  }}
>
  {spIcon(selectedAnimal.species)}
</div>
                <div>
                  <div style={{fontWeight:700,color:'#1B3A0F',fontSize:15}}>{selectedAnimal.tag_id} ({selectedAnimal.species})</div>
                  <div style={{fontSize:18,fontWeight:700,color:'#2D5016',marginTop:2}}>KES {parseFloat(askingPrice).toLocaleString()}</div>
                </div>
              </div>
            </div>
          )}

          <div style={{display:'flex',gap:12}}>
            <button type="submit" className="ap-submit" disabled={submitting||available.length===0}
              style={{flex:1,padding:'13px',background:'linear-gradient(135deg,#2D5016,#3B6B1A)',
                color:'#E8F5D0',border:'none',borderRadius:10,fontSize:15,fontWeight:700,
                cursor:submitting?'not-allowed':'pointer',opacity:submitting?0.7:1,
                display:'flex',alignItems:'center',justifyContent:'center',gap:10,
                transition:'opacity .2s,transform .15s',fontFamily:"'Georgia',serif"}}>
              {submitting ? (
  <>
    <span style={S.spin} />
    Listing…
  </>
) : (
  <>
    <Tag size={18} />
    List for Sale
  </>
)}
            </button>
            <button type="button" onClick={()=>navigate('/my-listings')} disabled={submitting}
              style={{padding:'13px 22px',background:'#F5F0E8',color:'#5A7A3E',
                border:'2px solid #D4C9B0',borderRadius:10,fontSize:14,fontWeight:600,
                cursor:'pointer',fontFamily:"'Georgia',serif"}}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddMarketListing;