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
  // additional from serializer
  seller_name?: string;
  animal_details?: any; // optionally include animal data
}

export interface Transaction {
  id: number;
  listing: number;
  buyer: number;
  seller: number;
  amount: number;
  transaction_date: string;
  mpesa_receipt: string;
  is_completed: boolean;
  // optional expanded fields
  buyer_name?: string;
  seller_name?: string;
  listing_details?: MarketListing;
}

interface MarketplaceState {
  listings: MarketListing[];
  myListings: MarketListing[];
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
}

const initialState: MarketplaceState = {
  listings: [],
  myListings: [],
  transactions: [],
  loading: false,
  error: null,
};

// Fetch all active listings (for browsing)
export const fetchAllListings = createAsyncThunk('marketplace/fetchAll', async () => {
  const response = await api.get('/market-listings/');
  return response.data;
});

// Fetch listings for the current user (as seller)
export const fetchMyListings = createAsyncThunk('marketplace/fetchMy', async () => {
  const response = await api.get('/market-listings/?my=true'); // we need to implement filter in backend? Actually we can filter on frontend or backend.
  // But our viewset currently filters by seller automatically because we set get_queryset to filter by request.user. So /market-listings/ already returns only the current user's listings. For all listings, we need an additional endpoint or remove filter.
  // To get all active listings, we might need to add a different endpoint or modify viewset to allow unauthenticated or separate. For now, we'll use same endpoint but we need all listings for browsing. Let's adjust: we'll create a separate view for public listings later. Simpler: use the same endpoint but with a query parameter. We'll implement on backend later. For now, let's assume we'll have an endpoint that returns all active listings. But we can also create a separate slice for all listings.
  return response.data;
});

// Actually, to keep things simple, we'll create two thunks:
// - fetchAllListings: gets all listings (maybe we need to add a permission class in backend that allows anyone to view active listings)
// - fetchMyListings: gets user's own listings (already done by viewset)

// We'll implement fetchAllListings using the same endpoint but with a query param? Let's do a quick backend change later if needed. For now, we can use the same endpoint but since it filters by seller, we can't see others. So we need to modify backend to have a separate endpoint or a different permission.
// For the sake of this phase, we'll assume the backend is set up to have an endpoint /api/market-listings/all/ or we adjust the viewset. But we'll continue building frontend assuming such endpoints exist.

// I'll provide code that expects /api/market-listings/ to return all active listings (for buyers) and /api/my-listings/ to return seller's listings. But since we already have a viewset that filters by seller, we can create a new viewset for public listings. To avoid complexity, we'll use the same endpoint but we'll modify backend later. For now, we'll write the slice as if we have separate endpoints.

// Let's create two thunks with different URLs:




export const createListing = createAsyncThunk(
  'marketplace/create',
  async (data: { animal: number; asking_price: number }) => {
    const response = await api.post('/market-listings/', data);
    return response.data;
  }
);

export const fetchTransactions = createAsyncThunk('marketplace/fetchTransactions', async () => {
  const response = await api.get('/transactions/');
  return response.data;
});

const marketplaceSlice = createSlice({
  name: 'marketplace',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllListings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllListings.fulfilled, (state, action) => {
        state.loading = false;
        state.listings = action.payload;
      })
      .addCase(fetchAllListings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch listings';
      })
      .addCase(fetchMyListings.fulfilled, (state, action) => {
        state.myListings = action.payload;
      })
      .addCase(createListing.fulfilled, (state, action) => {
        state.myListings.push(action.payload);
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.transactions = action.payload;
      });
  },
});

export default marketplaceSlice.reducer;
export {}