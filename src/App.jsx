import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, ROLES } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import PriorityBell from './components/PriorityBell';
import { useApp } from './context/AppContext';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const TechDashboard = lazy(() => import('./pages/TechDashboard'));
const BuildingHistory = lazy(() => import('./pages/BuildingHistory'));
const PendingBilling = lazy(() => import('./pages/PendingBilling'));
const MaintenanceDashboard = lazy(() => import('./pages/MaintenanceDashboard'));
const PerformanceStats = lazy(() => import('./pages/PerformanceStats'));
const StockDashboard = lazy(() => import('./pages/StockDashboard'));
const QuotesDashboard = lazy(() => import('./pages/QuotesDashboard'));

function PageFallback() {
  return (
    <div className="app-main">
      <div className="loading-state">
        <div className="loading-spinner" />
        <span className="text-secondary text-sm">Cargando…</span>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  const { claims, apiError, clearApiError } = useApp();

  return (
    <div className="app-layout">
      <Navbar />
      {apiError && (
        <div className="api-toast" role="alert">
          <span className="api-toast-msg">{apiError}</span>
          <button type="button" className="api-toast-close" onClick={clearApiError} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      )}
      {user && (user.role === ROLES.ADMIN || user.role === ROLES.SUPER_ADMIN) && (
        <PriorityBell claims={claims} />
      )}
      <Suspense fallback={<PageFallback />}>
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
      </Suspense>
    </div>
  );
}
