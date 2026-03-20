import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AppDispatch } from '../app/store';
import { addTransportRequest } from '../features/transport/transportSlice';
import MapPicker from '../components/MapPicker';

const AddTransportRequest: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    animal_count: '',
    destination: '',
    preferred_date: '',
  });
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    setOrigin({ lat, lng });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin) {
      alert('Please select a pickup location on the map.');
      return;
    }
    // Construct POINT geometry string: "POINT(lng lat)"
    const point = `POINT(${origin.lng} ${origin.lat})`;
    await dispatch(addTransportRequest({
      animal_count: parseInt(formData.animal_count),
      origin: point,
      destination: formData.destination,
      preferred_date: formData.preferred_date,
    }));
    navigate('/transport');
  };

  return (
    <div>
      <h2>Request Transport</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Number of animals:</label>
          <input
            name="animal_count"
            type="number"
            value={formData.animal_count}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Destination (market name):</label>
          <input
            name="destination"
            value={formData.destination}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Preferred date:</label>
          <input
            name="preferred_date"
            type="date"
            value={formData.preferred_date}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Pickup location (click on map):</label>
          <MapPicker onLocationSelect={handleLocationSelect} />
          {origin && (
            <p>Selected: {origin.lat.toFixed(5)}, {origin.lng.toFixed(5)}</p>
          )}
        </div>
        <button type="submit">Submit Request</button>
      </form>
      <button onClick={() => navigate('/transport')}>Cancel</button>
    </div>
  );
};

export default AddTransportRequest;
export {}