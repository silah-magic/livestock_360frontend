import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import api from '../services/api';
import { fetchHealthRecords, addHealthRecord, HealthRecord } from '../features/health/healthSlice';

const LivestockDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [animal, setAnimal] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<HealthRecord>>({
    animal: parseInt(id!),
    record_type: 'VACCINATION',
    service_date: new Date().toISOString().slice(0, 10),
  });

  const { records, loading: healthLoading } = useSelector((state: RootState) => state.health);

  useEffect(() => {
    const fetchAnimal = async () => {
      const res = await api.get(`/livestock/${id}/`);
      setAnimal(res.data);
    };
    fetchAnimal();
    dispatch(fetchHealthRecords(parseInt(id!)));
  }, [id, dispatch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(addHealthRecord(formData as HealthRecord));
    setShowForm(false);
    // reset form
    setFormData({
      animal: parseInt(id!),
      record_type: 'VACCINATION',
      service_date: new Date().toISOString().slice(0, 10),
    });
    dispatch(fetchHealthRecords(parseInt(id!))); // refresh list
  };

  if (!animal) return <div>Loading...</div>;

  // Helper for status color
  const statusColor = (status: string) => {
    switch (status) {
      case 'GREEN': return 'green';
      case 'YELLOW': return 'orange';
      case 'RED': return 'red';
      default: return 'gray';
    }
  };

  return (
    <div>
      <h2>Animal Details</h2>
      <p><strong>Tag ID:</strong> {animal.tag_id}</p>
      <p><strong>Species:</strong> {animal.species}</p>
      <p><strong>Breed:</strong> {animal.breed}</p>
      <p><strong>Birth Date:</strong> {animal.birth_date}</p>
      <p><strong>Colour:</strong> {animal.colour}</p>
      <p>
        <strong>Health Status:</strong> 
        <span style={{ color: statusColor(animal.health_status), fontWeight: 'bold', marginLeft: 8 }}>
          {animal.health_status}
        </span>
      </p>

      <hr />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>Health Records</h3>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Health Record'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ border: '1px solid #ccc', padding: 16, marginBottom: 20 }}>
          <div>
            <label>Record Type</label>
            <select name="record_type" value={formData.record_type} onChange={handleChange} required>
              <option value="VACCINATION">Vaccination</option>
              <option value="TREATMENT">Treatment</option>
              <option value="CHECKUP">Checkup</option>
              <option value="CERTIFICATION">Certification</option>
            </select>
          </div>
          <div>
            <label>Service Date</label>
            <input type="date" name="service_date" value={formData.service_date} onChange={handleChange} required />
          </div>
          <div>
            <label>Next Due Date (optional)</label>
            <input type="date" name="next_due_date" value={formData.next_due_date || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Diagnosis (optional)</label>
            <input name="diagnosis" value={formData.diagnosis || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Treatment Given (optional)</label>
            <textarea name="treatment_given" value={formData.treatment_given || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Medication Used (optional)</label>
            <input name="medication_used" value={formData.medication_used || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Dosage (optional)</label>
            <input name="dosage" value={formData.dosage || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Certificate Number (optional)</label>
            <input name="certificate_number" value={formData.certificate_number || ''} onChange={handleChange} />
          </div>
          <div>
            <label>Notes (optional)</label>
            <textarea name="notes" value={formData.notes || ''} onChange={handleChange} />
          </div>
          <button type="submit">Save Record</button>
        </form>
      )}

      {healthLoading ? (
        <div>Loading health records...</div>
      ) : (
        <ul>
          {records.map(rec => (
            <li key={rec.id}>
              <strong>{rec.record_type}</strong> on {rec.service_date}
              {rec.next_due_date && <span> – Next due: {rec.next_due_date}</span>}
              {rec.diagnosis && <span> – Diagnosis: {rec.diagnosis}</span>}
              {rec.notes && <p>{rec.notes}</p>}
            </li>
          ))}
        </ul>
      )}

      <button onClick={() => navigate('/livestock')}>Back to Livestock</button>
    </div>
  );
};

export default LivestockDetail;
export {}