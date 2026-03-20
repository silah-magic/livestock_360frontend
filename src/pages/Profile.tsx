import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store';
import api from '../services/api';

const Profile: React.FC = () => {
  const token = useSelector((state: RootState) => state.auth.token);
  const [profile, setProfile] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    phone_number: '',
    county: '',
    sub_county: '',
    preferred_language: '',
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profiles/me/');
        setProfile(res.data);
        setFormData({
          phone_number: res.data.phone_number || '',
          county: res.data.county || '',
          sub_county: res.data.sub_county || '',
          preferred_language: res.data.preferred_language || 'Maa',
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch(`/profiles/${profile.id}/`, formData);
      setMessage('Profile updated successfully');
      setEditMode(false);
      // Refresh profile
      const res = await api.get('/profiles/me/');
      setProfile(res.data);
    } catch (err) {
      console.error(err);
      setMessage('Update failed');
    }
  };

  if (!profile) return <div>Loading...</div>;

  return (
    <div style={{ maxWidth: 500, margin: 'auto', padding: 20 }}>
      <h2>My Profile</h2>
      {message && <p style={{ color: 'green' }}>{message}</p>}
      {!editMode ? (
        <div>
          <p><strong>Username:</strong> {profile.user?.username}</p>
          <p><strong>Phone:</strong> {profile.phone_number || 'Not set'}</p>
          <p><strong>County:</strong> {profile.county || 'Not set'}</p>
          <p><strong>Sub County:</strong> {profile.sub_county || 'Not set'}</p>
          <p><strong>Language:</strong> {profile.preferred_language || 'Not set'}</p>
          <button onClick={() => setEditMode(true)}>Edit Profile</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div>
            <label>Phone Number</label>
            <input name="phone_number" value={formData.phone_number} onChange={handleChange} />
          </div>
          <div>
            <label>County</label>
            <input name="county" value={formData.county} onChange={handleChange} />
          </div>
          <div>
            <label>Sub County</label>
            <input name="sub_county" value={formData.sub_county} onChange={handleChange} />
          </div>
          <div>
            <label>Preferred Language</label>
            <select name="preferred_language" value={formData.preferred_language} onChange={handleChange}>
              <option value="Maa">Maa</option>
              <option value="Swahili">Swahili</option>
              <option value="English">English</option>
            </select>
          </div>
          <button type="submit">Save</button>
          <button type="button" onClick={() => setEditMode(false)}>Cancel</button>
        </form>
      )}
    </div>
  );
};

export default Profile;
export {}