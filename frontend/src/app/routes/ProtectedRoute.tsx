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
  isAuthenticated,
  allowedRoles,
  userRole,
  redirectTo = '/auth/login',
}: ProtectedRouteProps): React.ReactElement {
  const authenticated =
    isAuthenticated ??
    (typeof window !== 'undefined' &&
      (window.localStorage.getItem('aqari_access_token') !== null ||
        window.localStorage.getItem('aqari_user') !== null));

  if (!authenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && (!userRole || !allowedRoles.includes(userRole))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
