import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getAccessToken, getStoredUserRole } from '@shared/services/apiClient';

export interface ProtectedRouteProps {
  isAuthenticated?: boolean;
  allowedRoles?: string[];
  userRole?: string;
  redirectTo?: string;
}

/**
 * RBAC-aware route guard reading active session token & role from props or localStorage.
 */
export function ProtectedRoute({
  isAuthenticated,
  allowedRoles,
  userRole,
  redirectTo = '/auth/login',
}: ProtectedRouteProps): React.ReactElement {
  const authed = isAuthenticated ?? Boolean(getAccessToken());
  const role = userRole ?? getStoredUserRole() ?? undefined;

  if (!authed) {
    return <Navigate to={redirectTo} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && (!role || !allowedRoles.includes(role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
