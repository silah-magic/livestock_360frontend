import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export interface MarketListing {
  id: number;
  animal: number;
  seller: number;
  asking_price: number;
  listed_date: string;
  status: 'ACTIVE' | 'SOLD' | 'WITHDRAWN';
  views: number;
  seller_name?: string;
  seller_phone?: string;
  animal_image?: string | null;
  animal_details?: {
    id: number;
    tag_id: string;
    species: string;
    breed?: string;
    colour?: string;
    image: string | null;
  };
}

export interface Transaction {
  id: number;
  listing: number | null;
  transport_request?: number | null;
  vet_request?: number | null;
  buyer: number;
  seller: number;
  amount: number;
  transaction_type?: string;
  transaction_date: string;
  mpesa_receipt: string;
  is_completed: boolean;
  buyer_name?: string;
  seller_name?: string;
  listing_details?: MarketListing;
  origin_name?: string;
  destination_name?: string;
}

interface SellerLocation {
  lat: number;
  lng: number;
  seller_name: string;
  seller_phone: string;
  location_name?: string;
}

interface MarketplaceState {
  allListings:    MarketListing[];
  myListings:     MarketListing[];
  transactions:   Transaction[];
  sellerLocations: Record<number, SellerLocation>; // keyed by listing id
  loading:        boolean;
  purchasing:     number | null;  // listing id being purchased
  error:          string | null;
  purchaseError:  string | null;
  purchaseResult: Record<number, string>; // listing id → result message
}

const initialState: MarketplaceState = {
  allListings: [], myListings: [], transactions: [],
  sellerLocations: {},
  loading: false, purchasing: null,
  error: null, purchaseError: null, purchaseResult: {},
};

export const fetchAllListings = createAsyncThunk(
  'marketplace/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const r = await api.get('/market-listings/public/');
      return r.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to fetch listings');
    }
  }
);

export const fetchMyListings = createAsyncThunk(
  'marketplace/fetchMy',
  async () => {
    const r = await api.get('/market-listings/');
    return r.data;
  }
);

export const createListing = createAsyncThunk(
  'marketplace/create',
  async (data: { animal: number; asking_price: number }, { rejectWithValue }) => {
    try {
      const r = await api.post('/market-listings/', data);
      return r.data;
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.detail || d?.error ||
        (typeof d === 'object' ? Object.values(d).flat().join(' ') : null) ||
        'Failed to create listing';
      return rejectWithValue(msg);
    }
  }
);

export const fetchTransactions = createAsyncThunk(
  'marketplace/fetchTransactions',
  async () => {
    const r = await api.get('/transactions/');
    return r.data;
  }
);

// ✅ NEW: Get seller's GPS location for a listing (shown immediately on Buy click)
export const fetchSellerLocation = createAsyncThunk(
  'marketplace/sellerLocation',
  async (listingId: number, { rejectWithValue }) => {
    try {
      const r = await api.get(`/market-listings/${listingId}/seller-location/`);
      return { listingId, location: r.data };
    } catch {
      return rejectWithValue('Seller location not available');
    }
  }
);

// ✅ NEW: Initiate M-Pesa STK push for marketplace purchase
export const initiateMarketplacePurchase = createAsyncThunk(
  'marketplace/initiatePurchase',
  async (listingId: number, { rejectWithValue }) => {
    try {
      const r = await api.post('/mpesa/stk/', { listing_id: listingId });
      return { listingId, data: r.data };
    } catch (err: any) {
      const d   = err.response?.data;
      const msg = d?.error || d?.detail || 'Payment initiation failed. Try again.';
      return rejectWithValue({ listingId, message: msg });
    }
  }
);

const marketplaceSlice = createSlice({
  name: 'marketplace',
  initialState,
  reducers: {
    clearPurchaseResult: (state, action) => {
      delete state.purchaseResult[action.payload];
    },
    // ✅ Remove listing from allListings when sold (optimistic update)
    removeListingById: (state, action) => {
      state.allListings = state.allListings.filter(l => l.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllListings.pending,   s => { s.loading = true; s.error = null; })
      .addCase(fetchAllListings.fulfilled, (s, a) => {
        s.loading = false;
        const d = a.payload;
        s.allListings = Array.isArray(d) ? d : d?.results || [];
      })
      .addCase(fetchAllListings.rejected,  (s, a) => { s.loading = false; s.error = a.payload as string; })

      .addCase(fetchMyListings.fulfilled, (s, a) => { s.myListings = a.payload; })
      .addCase(createListing.fulfilled,   (s, a) => { s.myListings.push(a.payload); })
      .addCase(fetchTransactions.fulfilled, (s, a) => { s.transactions = a.payload; })

      // Seller location
      .addCase(fetchSellerLocation.fulfilled, (s, a) => {
        s.sellerLocations[a.payload.listingId] = a.payload.location;
      })

      // Marketplace purchase STK push
      .addCase(initiateMarketplacePurchase.pending, (s, a) => {
        s.purchasing    = a.meta.arg;
        s.purchaseError = null;
      })
      .addCase(initiateMarketplacePurchase.fulfilled, (s, a) => {
        s.purchasing = null;
        s.purchaseResult[a.payload.listingId] =
          'STK push sent to your phone. Enter your M-Pesa PIN to complete purchase.';
      })
      .addCase(initiateMarketplacePurchase.rejected, (s, a) => {
        s.purchasing = null;
        const p = a.payload as any;
        if (p?.listingId) {
          s.purchaseResult[p.listingId] = p.message;
        }
      });
  },
});

export const { clearPurchaseResult, removeListingById } = marketplaceSlice.actions;
export default marketplaceSlice.reducer;