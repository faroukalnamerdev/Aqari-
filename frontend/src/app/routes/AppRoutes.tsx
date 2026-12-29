import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { BrokerDashboardPage } from '@features/broker-dashboard';
import { DeveloperDashboardPage } from '@features/developer-dashboard';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Application route registry.
 * Broker Dashboard: /broker/dashboard
 * Developer Dashboard: /developer/dashboard
 */
export function AppRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route path="/" element={<div>Aqari AI — Starter Skeleton</div>} />
      <Route path="/auth/*" element={<div>TODO: auth routes</div>} />
      <Route path="/properties/*" element={<div>TODO: properties routes</div>} />

      <Route element={<ProtectedRoute allowedRoles={['BROKER', 'ADMIN']} />}>
        <Route path="/broker" element={<Navigate to="/broker/dashboard" replace />} />
        <Route path="/broker/dashboard" element={<BrokerDashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['DEVELOPER', 'ADMIN']} />}>
        <Route path="/developer" element={<Navigate to="/developer/dashboard" replace />} />
        <Route path="/developer/dashboard" element={<DeveloperDashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/ai-valuation/*" element={<div>TODO: ai-valuation routes</div>} />
        <Route path="/favorites-compare/*" element={<div>TODO: favorites-compare routes</div>} />
        <Route path="/inquiries/*" element={<div>TODO: inquiries routes</div>} />
        <Route path="/owner/*" element={<div>TODO: owner-dashboard routes</div>} />
        <Route path="/admin/*" element={<div>TODO: admin-dashboard routes</div>} />
      </Route>
    </Routes>
  );
}
