import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

interface Livestock {
  id: number;
  tag_id: string;
  species: string;
  breed?: string;
  birth_date?: string;
  health_status: string;
}

interface LivestockState {
  animals: Livestock[];
  loading: boolean;
  error: string | null;
}

const initialState: LivestockState = {
  animals: [],
  loading: false,
  error: null,
};

export const fetchLivestock = createAsyncThunk('livestock/fetch', async () => {
  const response = await api.get('/livestock/');
  return response.data;
});

export const addLivestock = createAsyncThunk(
  'livestock/add',
  async (data: Partial<Livestock>) => {
    const response = await api.post('/livestock/', data);
    return response.data;
  }
);

const livestockSlice = createSlice({
  name: 'livestock',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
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
        state.error = action.error.message || 'Failed to fetch';
      })
      .addCase(addLivestock.fulfilled, (state, action) => {
        state.animals.push(action.payload);
      });
  },
});

export default livestockSlice.reducer;
export {}