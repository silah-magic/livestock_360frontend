import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

interface TransportRequest {
  id: number;
  animal_count: number;
  origin: string;
  destination: string;
  preferred_date: string;
  status: string;
  requester_name?: string;
  pooling_group?: number;
}

interface TransportState {
  requests: TransportRequest[];
  poolingGroups: Record<number, any>; // keyed by request id?
  trips: Record<number, any>;
  loading: boolean;
  error: string | null;
}

const initialState: TransportState = {
  requests: [],
  poolingGroups: {},  
  trips: {},
  loading: false,
  error: null,
};

export const fetchTransportRequests = createAsyncThunk('transport/fetch', async () => {
  const response = await api.get('/transport-requests/');
  return response.data;
});

export const addTransportRequest = createAsyncThunk(
  'transport/add',
  async (data: Partial<TransportRequest>) => {
    const response = await api.post('/transport-requests/', data);
    return response.data;
  }
);

export const fetchPoolingGroup = createAsyncThunk(
  'transport/fetchPoolingGroup',
  async (poolingGroupId: number) => {
    const response = await api.get(`/pooling-groups/${poolingGroupId}/`);
    return response.data;
  }
);

export const fetchTrip = createAsyncThunk(
  'transport/fetchTrip',
  async (tripId: number) => {
    const response = await api.get(`/trips/${tripId}/`);
    return response.data;
  }
);

const transportSlice = createSlice({
  name: 'transport',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransportRequests.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTransportRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.requests = action.payload;
      })
      .addCase(fetchTransportRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed';
      })
      .addCase(addTransportRequest.fulfilled, (state, action) => {
        state.requests.push(action.payload);
      });
  },
});

export default transportSlice.reducer;
export {}