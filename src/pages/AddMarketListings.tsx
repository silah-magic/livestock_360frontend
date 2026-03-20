import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { createListing, fetchMyListings } from '../features/marketplace/marketplaceSlice';
import { fetchLivestock } from '../features/livestock/livestockSlice';

const AddMarketListing: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { animals } = useSelector((state: RootState) => state.livestock);
  const [animalId, setAnimalId] = useState('');
  const [askingPrice, setAskingPrice] = useState('');

  useEffect(() => {
    dispatch(fetchLivestock());
  }, [dispatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(createListing({
      animal: parseInt(animalId),
      asking_price: parseFloat(askingPrice),
    }));
    navigate('/marketplace/my');
  };

  return (
    <div>
      <h2>Sell an Animal</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Animal</label>
          <select value={animalId} onChange={(e) => setAnimalId(e.target.value)} required>
            <option value="">Select an animal</option>
            {animals.map(animal => (
              <option key={animal.id} value={animal.id}>
                {animal.tag_id} ({animal.species}) - Status: {animal.health_status}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Asking Price (KES)</label>
          <input
            type="number"
            step="0.01"
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            required
          />
        </div>
        <button type="submit">List for Sale</button>
      </form>
      <button onClick={() => navigate('/marketplace')}>Cancel</button>
    </div>
  );
};

export default AddMarketListing;
export {}