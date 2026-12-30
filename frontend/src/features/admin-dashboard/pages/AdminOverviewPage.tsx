import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Card, EmptyState, Spinner } from '@shared/components';
import { ROLE_LABELS } from '@shared/constants';
import { ApiError } from '@shared/services/apiClient';
import type { Role } from '@shared/types';
import { formatDateTime } from '@shared/utils';
import { adminService } from '../services';
import type { AdminStatistics } from '../types';

export function AdminOverviewPage(): React.ReactElement {
  const [stats, setStats] = useState<AdminStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminService
      .getStatistics()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load system statistics.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Loading administrative overview..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Platform health, moderation queue, reports, and recent audit activity.</p>
        </div>
      </div>

      {error && <Alert variant="error" message={error} />}

      {stats && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total Users</div>
              <div className="kpi-value">{stats.users.total}</div>
              <div className="kpi-hint">+{stats.users.newLast7Days} in the last 7 days</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pending Property Reviews</div>
              <div className="kpi-value">{stats.properties.pendingReview}</div>
              <div className="kpi-hint">
                <Link to="/admin/moderation">Open moderation queue</Link>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Open Listing Reports</div>
              <div className="kpi-value">{stats.reports.open}</div>
              <div className="kpi-hint">{stats.reports.total} total reports</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Open Complaints</div>
              <div className="kpi-value">{stats.complaints.open}</div>
              <div className="kpi-hint">{stats.complaints.total} total complaints</div>
            </div>
          </div>

          <div className="two-col-grid">
            <Card title="Users by Role">
              <div className="stat-list">
                {(Object.keys(stats.users.byRole) as Role[]).map((role) => (
                  <div className="stat-row" key={role}>
                    <span>{ROLE_LABELS[role]}</span>
                    <Badge tone={role === 'ADMIN' ? 'info' : 'neutral'}>
                      {stats.users.byRole[role]}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Properties by Moderation Status">
              <div className="stat-list">
                <div className="stat-row">
                  <span>Pending Review</span>
                  <Badge tone="warning">{stats.properties.byStatus.PENDING}</Badge>
                </div>
                <div className="stat-row">
                  <span>Published</span>
                  <Badge tone="success">{stats.properties.byStatus.PUBLISHED}</Badge>
                </div>
                <div className="stat-row">
                  <span>Rejected</span>
                  <Badge tone="danger">{stats.properties.byStatus.REJECTED}</Badge>
                </div>
                <div className="stat-row">
                  <span>Draft</span>
                  <Badge tone="neutral">{stats.properties.byStatus.DRAFT}</Badge>
                </div>
                <div className="stat-row">
                  <span>Inactive</span>
                  <Badge tone="neutral">{stats.properties.byStatus.INACTIVE}</Badge>
                </div>
              </div>
            </Card>
          </div>

          <Card title="Recent Audit Activity">
            {stats.recentAuditLogs.length === 0 ? (
              <EmptyState title="No audit events yet" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Entity</th>
                      <th>Actor</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td>
                          <Badge tone="info">{log.action}</Badge>
                        </td>
                        <td>
                          {log.entityType}
                          {log.entityId ? ` (${log.entityId.slice(0, 8)}...)` : ''}
                        </td>
                        <td>{log.actor ? `${log.actor.fullName} (${log.actor.email})` : 'System'}</td>
                        <td>{formatDateTime(log.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
