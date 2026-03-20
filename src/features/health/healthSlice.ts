import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export interface HealthRecord {
  id: number;
  animal: number;            // animal ID
  record_type: 'VACCINATION' | 'TREATMENT' | 'CHECKUP' | 'CERTIFICATION';
  veterinarian: number | null;
  service_date: string;      // YYYY-MM-DD
  next_due_date?: string;
  diagnosis?: string;
  treatment_given?: string;
  medication_used?: string;
  dosage?: string;
  certificate_number?: string;
  notes?: string;
}

interface HealthState {
  records: HealthRecord[];
  loading: boolean;
  error: string | null;
}

const initialState: HealthState = {
  records: [],
  loading: false,
  error: null,
};

// Fetch health records for a specific animal
export const fetchHealthRecords = createAsyncThunk(
  'health/fetch',
  async (animalId: number) => {
    const response = await api.get(`/health-records/?animal=${animalId}`);
    return response.data;
  }
);

// Add a new health record
export const addHealthRecord = createAsyncThunk(
  'health/add',
  async (record: Omit<HealthRecord, 'id'>) => {
    const response = await api.post('/health-records/', record);
    return response.data;
  }
);

const healthSlice = createSlice({
  name: 'health',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchHealthRecords.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHealthRecords.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload;
      })
      .addCase(fetchHealthRecords.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch health records';
      })
      .addCase(addHealthRecord.fulfilled, (state, action) => {
        state.records.push(action.payload);
      });
  },
});

export default healthSlice.reducer;
export {}