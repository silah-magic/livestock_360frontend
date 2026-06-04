import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './app/store';
import Login from './pages/login';
import Signup from './pages/SignUp';
import Layout from './components/layouts';

import { jwtDecode } from 'jwt-decode';

const getUserTypeFromToken = (): string | null => {
  const token = localStorage.getItem('access');
  if (!token) return null;
  try { return (jwtDecode(token) as any).user_type || null; }
  catch { return null; }
};

const ProtectedRoute = ({
  children, allowedRoles,
}: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const token    = localStorage.getItem('access');
  const userType = getUserTypeFromToken();
  if (!token) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(userType || '')) return <Navigate to="/" />;
  return <>{children}</>;
};

const Fallback = () => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
    height:'60vh', fontFamily:"'Georgia',serif", color:'#5A7A3E', fontSize:14 }}>
    Loading…
  </div>
);

// ── Lazy imports ───────────────────────────────────────────────────────────────
const Dashboard            = React.lazy(()=>import('./pages/dashboard'));
const LivestockList        = React.lazy(()=>import('./pages/LivestockList'));
const AddLivestock         = React.lazy(()=>import('./pages/AddLivestock'));
const LivestockDetail      = React.lazy(()=>import('./pages/livestockdetail'));
const TransportRequests    = React.lazy(()=>import('./pages/TransportRequests'));
const AddTransportRequest  = React.lazy(()=>import('./pages/addtransportrequest'));
const MarketListings       = React.lazy(()=>import('./pages/MarketListings'));
const AddMarketListing     = React.lazy(()=>import('./pages/AddMarketListings'));
const MyListings           = React.lazy(()=>import('./pages/MyListings'));
const PriceData            = React.lazy(()=>import('./pages/PriceData'));
const TransactionHistory   = React.lazy(()=>import('./pages/TransactionHistory'));
const Profile              = React.lazy(()=>import('./pages/Profile'));
const Notifications        = React.lazy(()=>import('./pages/Notifications'));
const HealthRecords        = React.lazy(()=>import('./pages/HealthRecords'));
const VetRequests          = React.lazy(()=>import('./pages/Vetrequests'));
const TripManifest         = React.lazy(()=>import('./pages/Tripmanifest'));
const VehicleRegistration  = React.lazy(()=>import('./pages/Vehicleregistration'));
const ActivityLogs         = React.lazy(()=>import('./pages/Activitylogs'));

const W = (Component: React.ComponentType) => (
  <React.Suspense fallback={<Fallback />}><Component /></React.Suspense>
);

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="/login"  element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/"
            element={localStorage.getItem('access') ? <Layout /> : <Navigate to="/login" />}>

            <Route index element={W(Dashboard)} />

            {/* Livestock */}
            <Route path="livestock" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','VET']}>{W(LivestockList)}</ProtectedRoute>} />
            <Route path="livestock/add" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST']}>{W(AddLivestock)}</ProtectedRoute>} />
            <Route path="livestock/:id" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','VET']}>{W(LivestockDetail)}</ProtectedRoute>} />

            {/* Health */}
            <Route path="health-records" element={
              <ProtectedRoute allowedRoles={['ADMIN','VET','PASTORALIST']}>{W(HealthRecords)}</ProtectedRoute>} />

            {/* Vet requests */}
            <Route path="vet-requests" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','VET']}>{W(VetRequests)}</ProtectedRoute>} />

            {/* Transport */}
            <Route path="transport" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','TRANSPORTER']}>{W(TransportRequests)}</ProtectedRoute>} />
            <Route path="transport/add" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST']}>{W(AddTransportRequest)}</ProtectedRoute>} />

            {/* ✅ Vehicle registration — transporter only */}
            <Route path="my-vehicle" element={
              <ProtectedRoute allowedRoles={['TRANSPORTER','ADMIN']}>{W(VehicleRegistration)}</ProtectedRoute>} />

            {/* Trip manifest — transporter only */}
            <Route path="trip-manifest" element={
              <ProtectedRoute allowedRoles={['TRANSPORTER','ADMIN']}>{W(TripManifest)}</ProtectedRoute>} />

            {/* Marketplace */}
            <Route path="marketplace" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','BUYER']}>{W(MarketListings)}</ProtectedRoute>} />
            <Route path="marketplace/add" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST']}>{W(AddMarketListing)}</ProtectedRoute>} />
            <Route path="my-listings" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST']}>{W(MyListings)}</ProtectedRoute>} />

            <Route path="prices" element={
              <ProtectedRoute>{W(PriceData)}</ProtectedRoute>} />
            <Route path="transactions" element={
              <ProtectedRoute allowedRoles={['ADMIN','PASTORALIST','BUYER','TRANSPORTER','VET']}>{W(TransactionHistory)}</ProtectedRoute>} />
            <Route path="profile" element={<ProtectedRoute>{W(Profile)}</ProtectedRoute>} />
            <Route path="notifications" element={<ProtectedRoute>{W(Notifications)}</ProtectedRoute>} />
            <Route path="activity-logs" element={<ProtectedRoute>{W(ActivityLogs)}</ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        
      </BrowserRouter>
    </Provider>
  );
}

export default App;