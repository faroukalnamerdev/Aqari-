import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthContext';
import { Badge, Button } from '@shared/components';
import { ADMIN_NAV_ITEMS, PRIMARY_NAV_ITEMS, ROLE_LABELS } from '@shared/constants';

export function AppLayout(): React.ReactElement {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const visibleNav = PRIMARY_NAV_ITEMS.filter((item) => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  });

  const handleLogout = async () => {
    await logout(false);
    navigate('/auth/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand" style={{ textDecoration: 'none' }}>
          <span className="brand-mark">A</span>
          <span>Aqari AI</span>
        </Link>

        <div className="nav-section-title">Platform</div>
        <nav className="nav-list">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user?.role === 'ADMIN' && (
          <>
            <div className="nav-section-title">Administration</div>
            <nav className="nav-list">
              {ADMIN_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/admin'}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </>
        )}

        <div className="sidebar-footer">
          {isAuthenticated ? (
            <Button variant="secondary" block onClick={() => void handleLogout()}>
              Sign out
            </Button>
          ) : (
            <div className="form-stack" style={{ gap: 8 }}>
              <Link to="/auth/login">
                <Button variant="primary" block>
                  Sign in
                </Button>
              </Link>
              <Link to="/auth/register">
                <Button variant="secondary" block>
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">Aqari AI Platform</div>
          {user && (
            <div className="topbar-user">
              <div className="user-meta">
                <strong>{user.fullName}</strong>
                <small>{user.email}</small>
              </div>
              <Badge tone={user.role === 'ADMIN' ? 'info' : 'success'}>
                {ROLE_LABELS[user.role]}
              </Badge>
            </div>
          )}
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
