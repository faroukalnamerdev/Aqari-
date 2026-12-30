import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthContext';
import { Spinner } from '@shared/components';
import type { Role } from '@shared/types';

export interface ProtectedRouteProps {
  allowedRoles?: readonly Role[];
  redirectTo?: string;
}

/**
 * RBAC-aware route guard backed by AuthContext session state.
 * Note: Frontend checks are for UX only — authorization is always enforced on the Backend.
 */
export function ProtectedRoute({
  allowedRoles,
  redirectTo = '/auth/login',
}: ProtectedRouteProps): React.ReactElement {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Spinner label="Verifying session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
