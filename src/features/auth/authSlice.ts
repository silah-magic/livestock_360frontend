import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import { jwtDecode } from 'jwt-decode';

interface AuthState {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  user_type: string | null;
}

// ─── Restore user_type from existing token on page reload ───────────────────
function getUserTypeFromStorage(): string | null {
  try {
    const token = localStorage.getItem('access');
    if (!token) return null;
    const decoded: any = jwtDecode(token);
    // Check token hasn't expired
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      return null;
    }
    return decoded.user_type ?? null;
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('access'),
  isLoading: false,
  error: null,
  // ✅ FIX: Restore user_type from token on app load — no more null after refresh
  user_type: getUserTypeFromStorage(),
};

// ─── Async login thunk ───────────────────────────────────────────────────────
export const login = createAsyncThunk(
  'auth/login',
  async (
    { username, password }: { username: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('/token/', { username, password });
      return response.data;
    } catch (err: any) {
      // ✅ FIX: Surface real error message instead of generic failure
      const message =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Login failed. Please check your credentials.';
      return rejectWithValue(message);
    }
  }
);

// ─── Slice ───────────────────────────────────────────────────────────────────
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.user_type = null;
      state.error = null;
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // ✅ FIX: Handle pending — this is what shows the loading spinner
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        state.token = action.payload.access;
        localStorage.setItem('access', action.payload.access);
        localStorage.setItem('refresh', action.payload.refresh);
        const decoded: any = jwtDecode(action.payload.access);
        state.user_type = decoded.user_type ?? null;
      })
      // ✅ FIX: Handle rejection — show real error, stop spinner
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.token = null;
        state.user_type = null;
      });
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;