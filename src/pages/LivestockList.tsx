import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { fetchLivestock } from '../features/livestock/livestockSlice';
import { Skeleton, Box } from '@mui/material';

const LivestockList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { animals, loading, error } = useSelector((state: RootState) => state.livestock);

  useEffect(() => {
    dispatch(fetchLivestock());
  }, [dispatch]);

  if (loading) return (
 <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
  {[1, 2, 3].map(i => (
    <Skeleton key={i} variant="rectangular" height={60} />
  ))}
</Box>
);
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h2>My Livestock</h2>
      <Link to="/livestock/add">Add New Animal</Link>
      <ul>
        {animals.map((animal) => (
          <li key={animal.id}>
  <Link to={`/livestock/${animal.id}`}>
    {animal.tag_id} ({animal.species}) - Status: 
    <span style={{ color: 
      animal.health_status === 'GREEN' ? 'green' : 
      animal.health_status === 'YELLOW' ? 'orange' : 'red' 
    }}> {animal.health_status}</span>
  </Link>
</li>
        ))}
      </ul>
      <Link to="/">Back to Dashboard</Link>
    </div>
  );
};

export default LivestockList;
export {}