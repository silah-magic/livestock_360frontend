import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { store } from './app/store';
import theme from './theme';
import Login from './pages/login';
import Signup from './pages/SignUp';
import Layout from './components/layouts';
import OfflineIndicator from './components/OfflineIndicator';

// Lazy load pages for better performance (optional)
const Dashboard = React.lazy(() => import('./pages/dashboard'));
const LivestockList = React.lazy(() => import('./pages/LivestockList'));
const AddLivestock = React.lazy(() => import('./pages/AddLivestock'));
const LivestockDetail = React.lazy(() => import('./pages/livestockdetail'));
const TransportRequests = React.lazy(() => import('./pages/TransportRequests'));
const AddTransportRequest = React.lazy(() => import('./pages/addtransportrequest'));
const MarketListings = React.lazy(() => import('./pages/MarketListings'));
const AddMarketListing = React.lazy(() => import('./pages/AddMarketListings'));
const MyListings = React.lazy(() => import('./pages/MyListings'));
const PriceData = React.lazy(() => import('./pages/PriceData'));
const TransactionHistory = React.lazy(() => import('./pages/TransactionHistory'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Notifications = React.lazy(() => import('./pages/Notifications'));

function App() {
  const token = localStorage.getItem('access');

  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route
              path="/"
              element={
                token ? <Layout /> : <Navigate to="/login" />
              }
            >
              {/* All protected routes go here as children of Layout */}
              <Route index element={<React.Suspense fallback={<div>Loading...</div>}><Dashboard /></React.Suspense>} />
              <Route path="livestock" element={<React.Suspense fallback={<div>Loading...</div>}><LivestockList /></React.Suspense>} />
              <Route path="livestock/add" element={<React.Suspense fallback={<div>Loading...</div>}><AddLivestock /></React.Suspense>} />
              <Route path="livestock/:id" element={<React.Suspense fallback={<div>Loading...</div>}><LivestockDetail /></React.Suspense>} />
              <Route path="transport" element={<React.Suspense fallback={<div>Loading...</div>}><TransportRequests /></React.Suspense>} />
              <Route path="transport/add" element={<React.Suspense fallback={<div>Loading...</div>}><AddTransportRequest /></React.Suspense>} />
              <Route path="marketplace" element={<React.Suspense fallback={<div>Loading...</div>}><MarketListings /></React.Suspense>} />
              <Route path="marketplace/add" element={<React.Suspense fallback={<div>Loading...</div>}><AddMarketListing /></React.Suspense>} />
              <Route path="my-listings" element={<React.Suspense fallback={<div>Loading...</div>}><MyListings /></React.Suspense>} />
              <Route path="prices" element={<React.Suspense fallback={<div>Loading...</div>}><PriceData /></React.Suspense>} />
              <Route path="transactions" element={<React.Suspense fallback={<div>Loading...</div>}><TransactionHistory /></React.Suspense>} />
              <Route path="profile" element={<React.Suspense fallback={<div>Loading...</div>}><Profile /></React.Suspense>} />
              <Route path="notifications" element={<React.Suspense fallback={<div>Loading...</div>}><Notifications /></React.Suspense>} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
          <OfflineIndicator />
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  );
}

export default App;