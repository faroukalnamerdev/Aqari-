import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AddPropertyPage } from '@features/properties/pages/AddPropertyPage';
import { OwnerDashboardPage } from '@features/owner-dashboard/pages/OwnerDashboardPage';

/**
 * Application route registry skeleton.
 * TODO: Register page components from src/features/* and wire auth state into ProtectedRoute.
 */
export function AppRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route path="/" element={<div>Aqari AI — Starter Skeleton</div>} />
      <Route path="/auth/*" element={<div>TODO: auth routes</div>} />
      <Route path="/properties/new" element={<AddPropertyPage />} />
      <Route path="/properties/:id/edit" element={<AddPropertyPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/ai-valuation/*" element={<div>TODO: ai-valuation routes</div>} />
        <Route path="/favorites-compare/*" element={<div>TODO: favorites-compare routes</div>} />
        <Route path="/inquiries/*" element={<div>TODO: inquiries routes</div>} />
        <Route path="/owner/*" element={<OwnerDashboardPage />} />
        <Route path="/broker/*" element={<div>TODO: broker-dashboard routes</div>} />
        <Route path="/admin/*" element={<div>TODO: admin-dashboard routes</div>} />
      </Route>
    </Routes>
  );
}
