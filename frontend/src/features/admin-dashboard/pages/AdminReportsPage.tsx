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
import type { PaginatedResult, ReportStatus } from '@shared/types';
import { formatDateTime, statusTone } from '@shared/utils';
import { adminService } from '../services';
import type { ListingReportItem } from '../types';

const STATUSES: ReportStatus[] = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'];

export function AdminReportsPage(): React.ReactElement {
  const [data, setData] = useState<PaginatedResult<ListingReportItem> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [selected, setSelected] = useState<ListingReportItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<ReportStatus>('UNDER_REVIEW');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminService.listReports({
        page,
        limit: 15,
        search,
        status: statusFilter || undefined,
      });
      setData(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load reported listings.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const openModal = (item: ListingReportItem) => {
    setSelected(item);
    setTargetStatus(item.status === 'OPEN' ? 'UNDER_REVIEW' : item.status);
    setNote(item.resolutionNote ?? '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminService.updateReport(selected.id, {
        status: targetStatus,
        resolutionNote: note.trim() || undefined,
      });
      setFeedback({ type: 'success', message: 'Listing report updated.' });
      setSelected(null);
      await loadReports();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update report.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reported Listings</h1>
          <p>Investigate flagged property listings and record moderation outcomes.</p>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      <Card>
        <div className="toolbar">
          <Input
            placeholder="Search reason or property..."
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
          <Button variant="secondary" onClick={() => void loadReports()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading reported listings..." />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="No reported listings" description="All clear for the selected filter." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Reason</th>
                    <th>Reporter</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.property.title}</strong>
                        <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                          {item.property.status}
                        </div>
                      </td>
                      <td>
                        {item.reason}
                        {item.details && (
                          <div style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                            {item.details.slice(0, 80)}
                          </div>
                        )}
                      </td>
                      <td>{item.reporter.fullName}</td>
                      <td>
                        <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                      </td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>
                        <Button size="sm" variant="secondary" onClick={() => openModal(item)}>
                          Handle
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
          title={`Report: ${selected.property.title}`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={() => void handleSave()}>
                {saving ? 'Saving...' : 'Update report'}
              </Button>
            </>
          }
        >
          <div className="form-stack">
            <div style={{ fontSize: '0.88rem' }}>
              <strong>Reason:</strong> {selected.reason}
            </div>
            {selected.details && (
              <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>{selected.details}</div>
            )}
            <Select
              label="Report status"
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as ReportStatus)}
              options={STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <div className="field">
              <label htmlFor="report-note">Resolution note</label>
              <textarea
                id="report-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Document action taken..."
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
