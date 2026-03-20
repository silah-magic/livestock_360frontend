import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import livestockReducer from '../features/livestock/livestockSlice';
import transportReducer from '../features/transport/transportSlice';
import healthReducer from '../features/health/healthSlice';
import marketplaceReducer from '../features/marketplace/marketplaceSlice';
import priceReducer from '../features/pricedata/pricedataSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    livestock: livestockReducer,
    transport: transportReducer,
    health: healthReducer,
    marketplace: marketplaceReducer,
    price: priceReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;