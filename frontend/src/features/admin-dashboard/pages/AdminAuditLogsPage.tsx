import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Spinner,
} from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import type { PaginatedResult } from '@shared/types';
import { formatDateTime } from '@shared/utils';
import { adminService } from '../services';
import type { AuditLogEntry } from '../types';

export function AdminAuditLogsPage(): React.ReactElement {
  const [data, setData] = useState<PaginatedResult<AuditLogEntry> | null>(null);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminService.listAuditLogs({
        page,
        limit: 20,
        action: actionFilter || undefined,
        entityType: entityFilter || undefined,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, entityFilter]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Audit Logs</h1>
          <p>Immutable trail of authentication, authorization, and administrative actions.</p>
        </div>
      </div>

      {error && <Alert variant="error" message={error} />}

      <Card>
        <div className="toolbar">
          <Input
            placeholder="Filter by action (e.g. AUTH_LOGIN)"
            value={actionFilter}
            onChange={(e) => {
              setPage(1);
              setActionFilter(e.target.value);
            }}
          />
          <Input
            placeholder="Filter by entity (e.g. User)"
            value={entityFilter}
            onChange={(e) => {
              setPage(1);
              setEntityFilter(e.target.value);
            }}
          />
          <Button variant="secondary" onClick={() => void loadLogs()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading audit logs..." />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No audit logs found" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.createdAt)}</td>
                      <td>
                        <Badge tone="info">{log.action}</Badge>
                      </td>
                      <td>
                        {log.entityType}
                        {log.entityId && (
                          <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                            {log.entityId}
                          </div>
                        )}
                      </td>
                      <td>
                        {log.actor ? (
                          <>
                            {log.actor.fullName}
                            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                              {log.actor.email}
                            </div>
                          </>
                        ) : (
                          'System'
                        )}
                      </td>
                      <td>
                        <Button size="sm" variant="secondary" onClick={() => setSelected(log)}>
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      {selected && (
        <Modal title={`Audit Event: ${selected.action}`} onClose={() => setSelected(null)}>
          <div className="form-stack">
            <div style={{ fontSize: '0.86rem' }}>
              <strong>Timestamp:</strong> {formatDateTime(selected.createdAt)}
            </div>
            <div style={{ fontSize: '0.86rem' }}>
              <strong>Entity:</strong> {selected.entityType} ({selected.entityId ?? '—'})
            </div>
            <div style={{ fontSize: '0.86rem' }}>
              <strong>IP Address:</strong> {selected.ipAddress ?? '—'}
            </div>
            <div style={{ fontSize: '0.86rem' }}>
              <strong>User Agent:</strong> {selected.userAgent ?? '—'}
            </div>
            <div className="field">
              <label>Metadata</label>
              <pre className="code-block">
                {JSON.stringify(selected.metadata ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
