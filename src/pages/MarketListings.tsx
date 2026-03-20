import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { fetchAllListings } from '../features/marketplace/marketplaceSlice';

const MarketListings: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { listings, loading, error } = useSelector((state: RootState) => state.marketplace);

  useEffect(() => {
    dispatch(fetchAllListings());
  }, [dispatch]);

  if (loading) return <div>Loading listings...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h2>Marketplace</h2>
      <p>Animals for sale</p>
      <ul>
        {listings.map(listing => (
          <li key={listing.id}>
            <Link to={`/marketplace/${listing.id}`}>
              Animal ID: {listing.animal} - Price: KES {listing.asking_price}
              (Seller: {listing.seller_name})
            </Link>
           </li>
        ))}
      </ul>
      <Link to="/">Back to Dashboard</Link>
    </div>
  );
};

export default MarketListings;
export {}