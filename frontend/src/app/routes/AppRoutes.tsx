import React from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@app/layouts/AppLayout';
import { useAuth } from '@app/providers/AuthContext';
import {
  AdminAuditLogsPage,
  AdminComplaintsPage,
  AdminModerationPage,
  AdminOverviewPage,
  AdminReportsPage,
  AdminSettingsPage,
  AdminUsersPage,
} from '@features/admin-dashboard/pages';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@features/auth/pages';
import { OwnerDashboardPage } from '@features/owner-dashboard/pages';
import { AddPropertyPage } from '@features/properties/pages';
import { Button, Card } from '@shared/components';
import { ROLE_HOME_ROUTES } from '@shared/constants';
import { ProtectedRoute } from './ProtectedRoute';

function HomeRedirect(): React.ReactElement {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <Card>Loading...</Card>;
  }
  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME_ROUTES[user.role]} replace />;
  }
  return (
    <Card title="Welcome to Aqari AI">
      <p style={{ color: 'var(--muted)' }}>
        Sign in or create an account to access property listings, AI valuation, and role-specific
        dashboards.
      </p>
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <Link to="/auth/login">
          <Button>Sign in</Button>
        </Link>
        <Link to="/auth/register">
          <Button variant="secondary">Create account</Button>
        </Link>
      </div>
    </Card>
  );
}

function ModulePlaceholder({ title }: { title: string }): React.ReactElement {
  return (
    <Card title={title}>
      <p style={{ color: 'var(--muted)', margin: 0 }}>
        This module is assigned to its respective feature team and is protected by the shared
        authentication and RBAC guards.
      </p>
    </Card>
  );
}

function UnauthorizedPage(): React.ReactElement {
  return (
    <Card title="Access Denied (403)">
      <p style={{ color: 'var(--muted)' }}>
        You do not have permission to access this page.
      </p>
      <Link to="/">
        <Button variant="secondary">Return home</Button>
      </Link>
    </Card>
  );
}

function NotFoundPage(): React.ReactElement {
  return (
    <Card title="Page Not Found (404)">
      <p style={{ color: 'var(--muted)' }}>The requested page does not exist.</p>
      <Link to="/">
        <Button variant="secondary">Return home</Button>
      </Link>
    </Card>
  );
}

export function AppRoutes(): React.ReactElement {
  return (
    <Routes>
      {/* Authentication routes (standalone auth shell) */}
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
      <Route path="/auth/*" element={<Navigate to="/auth/login" replace />} />

      {/* Main application layout */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Public placeholder route owned by Search / Details team (Nasr) */}
        <Route path="/properties/*" element={<ModulePlaceholder title="Properties Module" />} />

        {/* Property submission & edit wizard (Member 03 — Ahmed Al-Shamiri) */}
        <Route element={<ProtectedRoute allowedRoles={['OWNER', 'BROKER', 'DEVELOPER', 'ADMIN']} />}>
          <Route path="/properties/new" element={<AddPropertyPage />} />
          <Route path="/properties/:id/edit" element={<AddPropertyPage />} />
        </Route>

        {/* Authenticated routes owned by other feature teams */}
        <Route element={<ProtectedRoute />}>
          <Route path="/ai-valuation/*" element={<ModulePlaceholder title="AI Valuation Module" />} />
          <Route
            path="/favorites-compare/*"
            element={<ModulePlaceholder title="Favorites & Compare Module" />}
          />
          <Route path="/inquiries/*" element={<ModulePlaceholder title="Inquiries Module" />} />
        </Route>

        {/* Owner Dashboard (Member 03 — Ahmed Al-Shamiri) */}
        <Route element={<ProtectedRoute allowedRoles={['OWNER', 'BROKER', 'DEVELOPER', 'ADMIN']} />}>
          <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['BROKER', 'ADMIN']} />}>
          <Route path="/broker/*" element={<ModulePlaceholder title="Broker Dashboard" />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['DEVELOPER', 'ADMIN']} />}>
          <Route path="/developer/*" element={<ModulePlaceholder title="Developer Portal" />} />
        </Route>

        {/* Admin Dashboard module (ADMIN only; also enforced strictly by backend RBAC) */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminOverviewPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/moderation" element={<AdminModerationPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
