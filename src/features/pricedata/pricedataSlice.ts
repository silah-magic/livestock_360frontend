import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export interface PriceData {
  id: number;
  market: string;
  species: string;
  average_price: number;
  min_price: number;
  max_price: number;
  date: string;
  source: string;
}

interface PriceState {
  data: PriceData[];
  loading: boolean;
  error: string | null;
}

const initialState: PriceState = {
  data: [],
  loading: false,
  error: null,
};

export const fetchPriceData = createAsyncThunk('price/fetch', async () => {
  const response = await api.get('/price-data/');
  return response.data;
});

const priceSlice = createSlice({
  name: 'price',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPriceData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPriceData.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchPriceData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch price data';
      });
  },
});

export default priceSlice.reducer;
export {}