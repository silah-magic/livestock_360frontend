import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AppDispatch } from '../app/store';
import { addTransportRequest } from '../features/transport/transportSlice';

const AddTransportRequest: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    animal_count: '',
    origin: 'POINT(36.8219 -1.2921)',
    destination: '',
    preferred_date: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(addTransportRequest({
      ...formData,
      animal_count: parseInt(formData.animal_count),
    }));
    navigate('/transport');
  };

  return (
    <div>
      <h2>Request Transport</h2>
      <form onSubmit={handleSubmit}>
        <input name="animal_count" type="number" placeholder="Number of animals" value={formData.animal_count} onChange={handleChange} required /><br />
        <input name="destination" placeholder="Destination (e.g., Kiserian)" value={formData.destination} onChange={handleChange} required /><br />
        <input name="preferred_date" type="date" placeholder="Preferred date" value={formData.preferred_date} onChange={handleChange} required /><br />
        <button type="submit">Submit</button>
      </form>
      <button onClick={() => navigate('/transport')}>Cancel</button>
    </div>
  );
};

export default AddTransportRequest;
export {}