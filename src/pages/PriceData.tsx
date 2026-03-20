import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import { fetchPriceData } from '../features/pricedata/pricedataSlice';
import { Link } from 'react-router-dom';

const PriceData: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { data, loading, error } = useSelector((state: RootState) => state.price);

  useEffect(() => {
    dispatch(fetchPriceData());
  }, [dispatch]);

  if (loading) return <div>Loading market prices...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h2>Market Prices</h2>
      <ul>
        {data.map(price => (
          <li key={price.id}>
            {price.market} - {price.species}: Avg KES {price.average_price} (range {price.min_price} - {price.max_price}) on {price.date}
          </li>
        ))}
      </ul>
   <Link to="/">Back</Link>
    </div>
  );
};

export default PriceData;