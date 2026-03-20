import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../app/store';
import { login } from '../features/auth/authSlice';
import api from '../services/api';

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    phone_number: '',
    county: '',
    preferred_language: 'Maa',
  });
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      // 1. Create user
      await api.post('/users/', {
        username: formData.username,
        password: formData.password,
      });
      // 2. After user created, we need to get the user's ID to update profile.
      // Actually we can update profile using the same user's ID? The profile is created automatically.
      // We need to fetch the user to get the ID, or we can use the same token endpoint to log in directly.
      // Let's log in immediately.
      await dispatch(login({ username: formData.username, password: formData.password })).unwrap();
      // After login, we can update the profile with extra fields.
      // The profile is already created with default values, but we need to update it.
      const profileRes = await api.get('/profiles/me/'); // we need an endpoint to get current profile
      const profileId = profileRes.data.id;
      await api.patch(`/profiles/${profileId}/`, {
        phone_number: formData.phone_number,
        county: formData.county,
        preferred_language: formData.preferred_language,
      });
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Signup failed');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '50px auto' }}>
      <h2>Sign Up</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <div>
          <label>Username</label>
          <input name="username" value={formData.username} onChange={handleChange} required />
        </div>
        <div>
          <label>Password</label>
          <input type="password" name="password" value={formData.password} onChange={handleChange} required />
        </div>
        <div>
          <label>Confirm Password</label>
          <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required />
        </div>
        <div>
          <label>Phone Number (e.g., +254712345678)</label>
          <input name="phone_number" value={formData.phone_number} onChange={handleChange} required />
        </div>
        <div>
          <label>County</label>
          <input name="county" value={formData.county} onChange={handleChange} />
        </div>
        <div>
          <label>Preferred Language</label>
          <select name="preferred_language" value={formData.preferred_language} onChange={handleChange}>
            <option value="Maa">Maa</option>
            <option value="Swahili">Swahili</option>
            <option value="English">English</option>
          </select>
        </div>
        <button type="submit">Sign Up</button>
      </form>
      <p>Already have an account? <a href="/login">Login</a></p>
    </div>
  );
};

export default Signup;
export {}