import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';

// Staff Pages
import StaffDashboard from './pages/staff/Dashboard';
import Stock from './pages/staff/Stock';
import Footfall from './pages/staff/Footfall';
import Beds from './pages/staff/Beds';
import Doctors from './pages/staff/Doctors';
import Tests from './pages/staff/Tests';
import Alerts from './pages/staff/Alerts';
import Dispense from './pages/staff/Dispense';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import Centres from './pages/admin/Centres';
import CentreDetail from './pages/admin/CentreDetail';
import AdminStaff from './pages/admin/Staff';
import AdminAlerts from './pages/admin/Alerts';
import Forecasts from './pages/admin/Forecasts';
import Redistribution from './pages/admin/Redistribution';
import Thresholds from './pages/admin/Thresholds';
import Reports from './pages/admin/Reports';

// Super Admin
import SuperAdmin from './pages/superadmin/SuperAdmin';

// Gateway Router to direct user to correct homepage based on role
const DashboardGateway: React.FC = () => {
  const { profile } = useAuth();
  
  if (!profile) return <Navigate to="/login" replace />;
  
  if (profile.role === 'staff') {
    return <Navigate to="/stock" replace />;
  } else if (profile.role === 'district_admin') {
    return <Navigate to="/admin/dashboard" replace />;
  } else if (profile.role === 'super_admin') {
    return <Navigate to="/superadmin" replace />;
  }
  
  return <Navigate to="/login" replace />;
};

// Layout wrapper for authenticated dashboard pages
const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-area">
        <Header />
        <main className="page-body">
          {children}
        </main>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          {/* Role Routing Gateway */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['staff', 'district_admin', 'super_admin']}>
                <DashboardGateway />
              </ProtectedRoute>
            } 
          />

          {/* Staff Routes */}
          <Route 
            path="/stock" 
            element={
              <ProtectedRoute allowedRoles={['staff', 'district_admin', 'super_admin']}>
                <DashboardLayout>
                  <Stock />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dispense" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Dispense />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/footfall" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Footfall />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/beds" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Beds />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/doctors" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Doctors />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/tests" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Tests />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/alerts" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Alerts />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/staff-dashboard" 
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <StaffDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />

          {/* Admin Routes */}
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <AdminDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/centres" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <Centres />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/centres/:id" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <CentreDetail />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/staff" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <AdminStaff />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/alerts" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <AdminAlerts />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/forecasts" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <Forecasts />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/redistribution" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <Redistribution />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/thresholds" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <Thresholds />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/reports" 
            element={
              <ProtectedRoute allowedRoles={['district_admin']}>
                <DashboardLayout>
                  <Reports />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />

          {/* Superadmin Routes */}
          <Route 
            path="/superadmin" 
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <DashboardLayout>
                  <SuperAdmin />
                </DashboardLayout>
              </ProtectedRoute>
            } 
          />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
