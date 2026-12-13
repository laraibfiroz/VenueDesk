import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ConfigProvider } from './context/ConfigContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import RoleRoute from './components/common/RoleRoute.jsx';
import AppShell from './components/layout/AppShell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import VenuesPage from './pages/VenuesPage.jsx';
import VenueDetailPage from './pages/VenueDetailPage.jsx';
import NewBookingPage from './pages/NewBookingPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import BookingDetailPage from './pages/BookingDetailPage.jsx';
import CoordinatorQueuePage from './pages/CoordinatorQueuePage.jsx';
import ManageVenuesPage from './pages/ManageVenuesPage.jsx';
import ManageEquipmentPage from './pages/ManageEquipmentPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Spinner from './components/common/Spinner.jsx';

function AppRoutes() {
  const { loading } = useAuth();
  if (loading) return <Spinner />;
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/venues" element={<VenuesPage />} />
        <Route path="/venues/:id" element={<VenueDetailPage />} />
        <Route path="/book" element={<NewBookingPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="/bookings/:id" element={<BookingDetailPage />} />
        <Route path="/coordinator/queue" element={<RoleRoute role="coordinator"><CoordinatorQueuePage /></RoleRoute>} />
        <Route path="/coordinator/venues" element={<RoleRoute role="coordinator"><ManageVenuesPage /></RoleRoute>} />
        <Route path="/coordinator/equipment" element={<RoleRoute role="coordinator"><ManageEquipmentPage /></RoleRoute>} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ConfigProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </ConfigProvider>
    </AuthProvider>
  );
}
