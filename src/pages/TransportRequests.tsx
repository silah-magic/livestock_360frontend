import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { fetchTransportRequests } from '../features/transport/transportSlice';
import api from '../services/api';


const TransportRequests: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { requests, loading } = useSelector((state: RootState) => state.transport);
  const [poolingDetails, setPoolingDetails] = useState<Record<number, any>>({});
  const [tripDetails, setTripDetails] = useState<Record<number, any>>({});

  useEffect(() => {
    dispatch(fetchTransportRequests());
  }, [dispatch]);

  // Fetch details for each request that has pooling_group
  useEffect(() => {
    const fetchDetails = async () => {
      const newPooling: Record<number, any> = {};
      const newTrips: Record<number, any> = {};
      for (const req of requests) {
        if (req.pooling_group && !poolingDetails[req.id]) {
          try {
            const pg = await api.get(`/pooling-groups/${req.pooling_group}/`);
            newPooling[req.id] = pg.data;
            if (pg.data.trip && !tripDetails[req.id]) {
              const trip = await api.get(`/trips/${pg.data.trip}/`);
              newTrips[req.id] = trip.data;
            }
          } catch (err) {
            console.error(err);
          }
        }
      }
      setPoolingDetails(prev => ({ ...prev, ...newPooling }));
      setTripDetails(prev => ({ ...prev, ...newTrips }));
    };
    if (requests.length) fetchDetails();
  }, [requests]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>My Transport Requests</h2>
      <Link to="/transport/add">New Request</Link>
      <ul>
        {requests.map(req => (
          <li key={req.id}>
            {req.animal_count} animals to {req.destination} – Status: {req.status}
            {req.pooling_group && poolingDetails[req.id] && (
              <div>
                <strong>Pooling Group:</strong> {poolingDetails[req.id].total_animals} animals total
                {tripDetails[req.id] && (
                  <div>
                    <strong>Trip:</strong> Departure {new Date(tripDetails[req.id].departure_time).toLocaleString()}
                    <br />
                    Cost per animal: KES {tripDetails[req.id].cost_per_animal}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Link to="/">Back</Link>
    </div>
  );
};

export default TransportRequests;
export {}