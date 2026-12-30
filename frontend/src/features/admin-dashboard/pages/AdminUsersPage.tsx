import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@app/providers/AuthContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Select,
  Spinner,
} from '@shared/components';
import { ROLE_LABELS } from '@shared/constants';
import { ApiError } from '@shared/services/apiClient';
import type { PaginatedResult, Role, UserStatus } from '@shared/types';
import { formatDateTime, statusTone } from '@shared/utils';
import { adminService } from '../services';
import type { AdminUserItem } from '../types';

const ALL_ROLES: Role[] = ['BUYER', 'OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'];
const ALL_STATUSES: UserStatus[] = ['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'];

export function AdminUsersPage(): React.ReactElement {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<PaginatedResult<AdminUserItem> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminService.listUsers({
        page,
        limit: 15,
        search,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      });
      setData(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load users.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, role: Role) => {
    setFeedback(null);
    setBusyId(userId);
    try {
      await adminService.updateUserRole(userId, role);
      setFeedback({ type: 'success', message: 'User role updated.' });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update user role.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (userId: string, status: UserStatus) => {
    setFeedback(null);
    setBusyId(userId);
    try {
      await adminService.updateUserStatus(userId, status);
      setFeedback({ type: 'success', message: 'User status updated.' });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update user status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Users Management</h1>
          <p>Search accounts, assign roles, and suspend or activate access.</p>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      <Card>
        <div className="toolbar">
          <Input
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
          <Select
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            options={[
              { value: '', label: 'All roles' },
              ...ALL_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
            ]}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={[
              { value: '', label: 'All statuses' },
              ...ALL_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
          <Button variant="secondary" onClick={() => void loadUsers()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading users..." />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No users found" description="Adjust filters or search criteria." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const isSelf = currentUser?.id === item.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.fullName}</strong>
                          <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                            {item.email}
                          </div>
                        </td>
                        <td>
                          <select
                            className="select"
                            style={{ minWidth: 140 }}
                            disabled={busyId === item.id || isSelf}
                            value={item.role}
                            onChange={(e) => void handleRoleChange(item.id, e.target.value as Role)}
                          >
                            {ALL_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                            {!isSelf && (
                              <Button
                                size="sm"
                                variant={item.status === 'SUSPENDED' ? 'primary' : 'secondary'}
                                disabled={busyId === item.id}
                                onClick={() =>
                                  void handleStatusChange(
                                    item.id,
                                    item.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
                                  )
                                }
                              >
                                {item.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                              </Button>
                            )}
                          </div>
                        </td>
                        <td>{formatDateTime(item.lastLoginAt)}</td>
                        <td>{formatDateTime(item.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
