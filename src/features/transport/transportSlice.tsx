import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export interface TransportRequest {
  id: number;
  animal_count: number;
  origin: string;
  destination_name: string;
  preferred_date: string;
  preferred_time_window?: string;
  vehicle_size_preference?: string;
  status: 'PENDING'|'POOLED'|'ASSIGNED'|'IN_TRANSIT'|'COMPLETED'|'CANCELLED';
  requester_name?: string;
  requester_phone?: string;
  accepted_by_name?: string;
  accepted_by_phone?: string;
  pooling_group?: number;
  trip_cost?: number;
  mpesa_receipt?: string;
  payment_status?: 'PENDING'|'PAID'|'FAILED';
}

interface TransportState {
  requests:    TransportRequest[];
  loading:     boolean;
  submitting:  boolean;
  accepting:   number | null;
  completing:  number | null;   // ✅ NEW — id being marked complete
  error:       string | null;
  submitError: string | null;
}

const initialState: TransportState = {
  requests: [],
  loading: false, submitting: false,
  accepting: null, completing: null,
  error: null, submitError: null,
};

export const fetchTransportRequests = createAsyncThunk(
  'transport/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const r = await api.get('/transport-requests/');
      return r.data;
    } catch (err: any) {
      return rejectWithValue(
        err.response?.data?.detail || 'Failed to load requests'
      );
    }
  }
);

export const addTransportRequest = createAsyncThunk(
  'transport/add',
  async (data: {
    animal_count: number;
    origin: string;
    destination_name: string;
    preferred_date: string;
    preferred_time_window?: string;
  }, { rejectWithValue }) => {
    try {
      const r = await api.post('/transport-requests/', data);
      return r.data;
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.detail || d?.error ||
        (typeof d === 'object' ? Object.values(d).flat().join(' ') : null) ||
        'Failed to submit request';
      return rejectWithValue(msg);
    }
  }
);

export const acceptTransportRequest = createAsyncThunk(
  'transport/accept',
  async (requestId: number, { rejectWithValue }) => {
    try {
      const r = await api.post(`/transport-requests/${requestId}/accept/`);
      return { requestId, data: r.data };
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.error || d?.detail || 'Could not accept request';
      return rejectWithValue(msg);
    }
  }
);

// ✅ NEW: Pastoralist marks trip as complete
export const markTransportComplete = createAsyncThunk(
  'transport/markComplete',
  async (requestId: number, { rejectWithValue }) => {
    try {
      const r = await api.post(`/transport-requests/${requestId}/mark-complete/`);
      return { requestId, data: r.data };
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.error || d?.detail || 'Could not mark as complete';
      return rejectWithValue(msg);
    }
  }
);

export const updateDriverLocation = createAsyncThunk(
  'transport/updateLocation',
  async ({ requestId, lat, lng }: { requestId:number; lat:number; lng:number },
         { rejectWithValue }) => {
    try {
      await api.post(`/transport-requests/${requestId}/update-location/`, { lat, lng });
      return { requestId, lat, lng };
    } catch {
      return rejectWithValue('Could not update location');
    }
  }
);

export const fetchDriverLocation = createAsyncThunk(
  'transport/driverLocation',
  async (requestId: number, { rejectWithValue }) => {
    try {
      const r = await api.get(`/transport-requests/${requestId}/driver-location/`);
      return { requestId, location: r.data };
    } catch {
      return rejectWithValue('Driver location not available');
    }
  }
);

export const fetchPoolingGroup = createAsyncThunk(
  'transport/fetchPoolingGroup',
  async (id: number) => {
    const r = await api.get(`/pooling-groups/${id}/`);
    return r.data;
  }
);

export const fetchTrip = createAsyncThunk(
  'transport/fetchTrip',
  async (id: number) => {
    const r = await api.get(`/trips/${id}/`);
    return r.data;
  }
);

// ── Slice ─────────────────────────────────────────────────────────────────────
const transportSlice = createSlice({
  name: 'transport',
  initialState,
  reducers: {
    clearSubmitError: (state) => { state.submitError = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransportRequests.pending,   s => { s.loading = true; s.error = null; })
      .addCase(fetchTransportRequests.fulfilled, (s, a) => { s.loading = false; s.requests = a.payload; })
      .addCase(fetchTransportRequests.rejected,  (s, a) => { s.loading = false; s.error = a.payload as string; })

      .addCase(addTransportRequest.pending,   s => { s.submitting = true; s.submitError = null; })
      .addCase(addTransportRequest.fulfilled, (s, a) => { s.submitting = false; s.requests.push(a.payload); })
      .addCase(addTransportRequest.rejected,  (s, a) => { s.submitting = false; s.submitError = a.payload as string; })

      // Accept — update status + trip_cost + driver info in place
      .addCase(acceptTransportRequest.pending,   (s, a) => { s.accepting = a.meta.arg; })
      .addCase(acceptTransportRequest.fulfilled, (s, a) => {
        s.accepting = null;
        const req = s.requests.find(r => r.id === a.payload.requestId);
        if (req) {
          req.status          = 'ASSIGNED';
          req.trip_cost       = a.payload.data.trip_cost;
          req.accepted_by_name  = a.payload.data.accepted_by;
          req.accepted_by_phone = a.payload.data.phone;
        }
      })
      .addCase(acceptTransportRequest.rejected, s => { s.accepting = null; })

      // ✅ Mark complete — update status in place
      .addCase(markTransportComplete.pending,   (s, a) => { s.completing = a.meta.arg; })
      .addCase(markTransportComplete.fulfilled, (s, a) => {
        s.completing = null;
        const req = s.requests.find(r => r.id === a.payload.requestId);
        if (req) {
          req.status    = 'COMPLETED';
          req.trip_cost = a.payload.data.trip_cost ?? req.trip_cost;
        }
      })
      .addCase(markTransportComplete.rejected, s => { s.completing = null; });
  },
});

export const { clearSubmitError } = transportSlice.actions;
export default transportSlice.reducer;