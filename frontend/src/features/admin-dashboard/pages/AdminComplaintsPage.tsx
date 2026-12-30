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
import type { ComplaintStatus, PaginatedResult } from '@shared/types';
import { formatDateTime, statusTone } from '@shared/utils';
import { adminService } from '../services';
import type { ComplaintItem } from '../types';

const STATUSES: ComplaintStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export function AdminComplaintsPage(): React.ReactElement {
  const [data, setData] = useState<PaginatedResult<ComplaintItem> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [selected, setSelected] = useState<ComplaintItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<ComplaintStatus>('IN_PROGRESS');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminService.listComplaints({
        page,
        limit: 15,
        search,
        status: statusFilter || undefined,
      });
      setData(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load complaints.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints]);

  const openModal = (item: ComplaintItem) => {
    setSelected(item);
    setTargetStatus(item.status === 'OPEN' ? 'IN_PROGRESS' : item.status);
    setNote(item.resolutionNote ?? '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminService.updateComplaint(selected.id, {
        status: targetStatus,
        resolutionNote: note.trim() || undefined,
      });
      setFeedback({ type: 'success', message: 'Complaint updated.' });
      setSelected(null);
      await loadComplaints();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update complaint.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Complaints Management</h1>
          <p>Review user complaints, track progress, and record resolutions.</p>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      <Card>
        <div className="toolbar">
          <Input
            placeholder="Search subject or description..."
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
          <Button variant="secondary" onClick={() => void loadComplaints()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading complaints..." />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No complaints found" description="Try changing the status filter." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Category</th>
                    <th>Submitted By</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.subject}</strong>
                        <div style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                          {item.description.slice(0, 80)}
                        </div>
                      </td>
                      <td>{item.category || 'General'}</td>
                      <td>{item.user.fullName}</td>
                      <td>
                        <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                      </td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>
                        <Button size="sm" variant="secondary" onClick={() => openModal(item)}>
                          Manage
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
          title={selected.subject}
          onClose={() => setSelected(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={() => void handleSave()}>
                {saving ? 'Saving...' : 'Save resolution'}
              </Button>
            </>
          }
        >
          <div className="form-stack">
            <div style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>{selected.description}</div>
            <Select
              label="Complaint status"
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as ComplaintStatus)}
              options={STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <div className="field">
              <label htmlFor="complaint-note">Resolution note</label>
              <textarea
                id="complaint-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write resolution details..."
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
