import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, ROLES } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TechDashboard from './pages/TechDashboard';
import BuildingHistory from './pages/BuildingHistory';
import PendingBilling from './pages/PendingBilling';
import MaintenanceDashboard from './pages/MaintenanceDashboard';
import PerformanceStats from './pages/PerformanceStats';
import StockDashboard from './pages/StockDashboard';
import QuotesDashboard from './pages/QuotesDashboard';
import PriorityBell from './components/PriorityBell';
import { useApp } from './context/AppContext';

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  const { claims } = useApp();

  return (
    <div className="app-layout">
      <Navbar />
      {user && (user.role === ROLES.ADMIN || user.role === ROLES.SUPER_ADMIN) && (
        <PriorityBell claims={claims} />
      )}
      <Routes>
        <Route path="/" element={user ? <Navigate to={user.role === ROLES.TECH ? '/tecnico' : '/admin'} /> : <Login />} />

        <Route path="/admin" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <AdminDashboard />
          </ProtectedRoute>
        } />

        <Route path="/tecnico" element={
          <ProtectedRoute roles={[ROLES.TECH, ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <TechDashboard />
          </ProtectedRoute>
        } />

        <Route path="/historial" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <BuildingHistory />
          </ProtectedRoute>
        } />

        <Route path="/facturacion" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <PendingBilling />
          </ProtectedRoute>
        } />

        <Route path="/mantenimiento" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <MaintenanceDashboard />
          </ProtectedRoute>
        } />

        <Route path="/rendimiento" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <PerformanceStats />
          </ProtectedRoute>
        } />

        <Route path="/stock" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <StockDashboard />
          </ProtectedRoute>
        } />
        
        <Route path="/presupuestos" element={
          <ProtectedRoute roles={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}>
            <QuotesDashboard />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
