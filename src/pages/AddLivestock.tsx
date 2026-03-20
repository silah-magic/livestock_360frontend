import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AppDispatch } from '../app/store';
import { addLivestock } from '../features/livestock/livestockSlice';

const AddLivestock: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    tag_id: '',
    species: '',
    breed: '',
    birth_date: '',
    colour: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(addLivestock(formData));
    navigate('/livestock');
  };

  return (
    <div>
      <h2>Add Livestock</h2>
      <form onSubmit={handleSubmit}>
        <input name="tag_id" placeholder="Tag ID" value={formData.tag_id} onChange={handleChange} required /><br />
        <input name="species" placeholder="Species (Goat/Sheep/Cattle)" value={formData.species} onChange={handleChange} required /><br />
        <input name="breed" placeholder="Breed" value={formData.breed} onChange={handleChange} /><br />
        <input name="birth_date" type="date" placeholder="Birth Date" value={formData.birth_date} onChange={handleChange} /><br />
        <input name="colour" placeholder="Colour" value={formData.colour} onChange={handleChange} /><br />
        <button type="submit">Submit</button>
      </form>
      <button onClick={() => navigate('/livestock')}>Cancel</button>
    </div>
  );
};

export default AddLivestock;
export {}