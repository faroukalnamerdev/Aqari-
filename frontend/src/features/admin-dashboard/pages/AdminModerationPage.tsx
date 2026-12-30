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
  Select,
  Spinner,
} from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import type { PaginatedResult, PropertyStatus } from '@shared/types';
import { formatCurrency, formatDateTime, statusTone } from '@shared/utils';
import { adminService } from '../services';
import type { AdminPropertyItem } from '../types';

const STATUSES: PropertyStatus[] = [
  'PENDING',
  'PUBLISHED',
  'REJECTED',
  'DRAFT',
  'INACTIVE',
];

export function AdminModerationPage(): React.ReactElement {
  const [data, setData] = useState<PaginatedResult<AdminPropertyItem> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [selected, setSelected] = useState<AdminPropertyItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<PropertyStatus>('PUBLISHED');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminService.listProperties({
        page,
        limit: 15,
        search,
        status: statusFilter || undefined,
      });
      setData(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load properties.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const openModal = (item: AdminPropertyItem) => {
    setSelected(item);
    setTargetStatus(item.status === 'PENDING' ? 'PUBLISHED' : item.status);
    setNote(item.moderationNote ?? '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminService.moderateProperty(selected.id, {
        status: targetStatus,
        moderationNote: note.trim() || undefined,
      });
      setFeedback({ type: 'success', message: `Property marked as ${targetStatus}.` });
      setSelected(null);
      await loadProperties();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to moderate property.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Property Moderation</h1>
          <p>Review submitted listings before publishing or archiving them.</p>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      <Card>
        <div className="toolbar">
          <Input
            placeholder="Search title, city, or owner..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={[
              { value: '', label: 'All statuses' },
              ...STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
          <Button variant="secondary" onClick={() => void loadProperties()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading moderation queue..." />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No listings in this view"
            description="Change the status filter to inspect other listings."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Owner</th>
                    <th>Price</th>
                    <th>Reports</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                          {item.city || 'No city'} · {formatDateTime(item.createdAt)}
                        </div>
                      </td>
                      <td>
                        {item.owner.fullName}
                        <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                          {item.owner.email}
                        </div>
                      </td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>{item._count?.reports ?? 0}</td>
                      <td>
                        <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                      </td>
                      <td>
                        <Button size="sm" variant="secondary" onClick={() => openModal(item)}>
                          Review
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
        <Modal
          title={`Moderate: ${selected.title}`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={() => void handleSave()}>
                {saving ? 'Saving...' : 'Save decision'}
              </Button>
            </>
          }
        >
          <div className="form-stack">
            <Select
              label="Moderation status"
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as PropertyStatus)}
              options={STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <div className="field">
              <label htmlFor="mod-note">Moderation note</label>
              <textarea
                id="mod-note"
                className="textarea"
                placeholder="Explain approval, rejection reason, or required edits..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
