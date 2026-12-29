import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export interface ProtectedRouteProps {
  isAuthenticated?: boolean;
  allowedRoles?: string[];
  userRole?: string;
  redirectTo?: string;
}

/**
 * RBAC-aware route guard skeleton.
 * TODO: Connect to auth feature session/context state.
 */
export function ProtectedRoute({
  isAuthenticated = false,
  allowedRoles,
  userRole,
  redirectTo = '/auth/login',
}: ProtectedRouteProps): React.ReactElement {
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && (!userRole || !allowedRoles.includes(userRole))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
