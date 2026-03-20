import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { fetchMyListings } from '../features/marketplace/marketplaceSlice';

const MyListings: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { myListings, loading } = useSelector((state: RootState) => state.marketplace);

  useEffect(() => {
    dispatch(fetchMyListings());
  }, [dispatch]);

  if (loading) return <div>Loading your listings...</div>;

  return (
    <div>
      <h2>My Listings</h2>
      <Link to="/marketplace/add">Sell New Animal</Link>
      <ul>
        {myListings.map(listing => (
          <li key={listing.id}>
            Animal ID: {listing.animal} - Price: KES {listing.asking_price} - Status: {listing.status}
          </li>
        ))}
      </ul>
      <Link to="/">Back</Link>
    </div>
  );
};

export default MyListings;
export {}