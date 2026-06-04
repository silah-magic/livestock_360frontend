import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Livestock {
  id: number;
  tag_id: string;
  species: string;
  breed?: string;
  birth_date?: string;
  colour?: string;
  health_status: 'GREEN' | 'YELLOW' | 'RED';
  image?: string;
}

interface LivestockState {
  animals: Livestock[];
  loading: boolean;
  submitting: boolean;      // ✅ separate flag for add/delete so list doesn't flicker
  error: string | null;
  submitError: string | null;
}

const initialState: LivestockState = {
  animals: [],
  loading: false,
  submitting: false,
  error: null,
  submitError: null,
};

// ─── Thunks ───────────────────────────────────────────────────────────────────
export const fetchLivestock = createAsyncThunk(
  'livestock/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/livestock/');
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to load livestock');
    }
  }
);

export const addLivestock = createAsyncThunk(
  'livestock/add',
  async (data: FormData, { rejectWithValue }) => {
    try {
      const response = await api.post('/livestock/', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (err: any) {
      // ✅ FIX: surface real validation errors from Django
      const data = err.response?.data;
      const message =
        data?.detail ||
        data?.error ||
        (typeof data === 'object' ? Object.values(data).flat().join(' ') : null) ||
        'Failed to add animal';
      return rejectWithValue(message);
    }
  }
);

export const deleteLivestock = createAsyncThunk(
  'livestock/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await api.delete(`/livestock/${id}/`);
      return id;
    } catch (err: any) {
      return rejectWithValue('Failed to delete animal');
    }
  }
);

// ─── Slice ────────────────────────────────────────────────────────────────────
const livestockSlice = createSlice({
  name: 'livestock',
  initialState,
  reducers: {
    clearSubmitError: (state) => { state.submitError = null; },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchLivestock.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLivestock.fulfilled, (state, action) => {
        state.loading = false;
        state.animals = action.payload;
      })
      .addCase(fetchLivestock.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // add
      .addCase(addLivestock.pending, (state) => {
        state.submitting = true;
        state.submitError = null;
      })
      .addCase(addLivestock.fulfilled, (state, action) => {
        state.submitting = false;
        // ✅ FIX: push to array so animal appears immediately without re-fetch
        state.animals.push(action.payload);
      })
      .addCase(addLivestock.rejected, (state, action) => {
        state.submitting = false;
        state.submitError = action.payload as string;
      })
      // delete
      .addCase(deleteLivestock.fulfilled, (state, action) => {
        state.animals = state.animals.filter(a => a.id !== action.payload);
      });
  },
});

export const { clearSubmitError } = livestockSlice.actions;
export default livestockSlice.reducer;