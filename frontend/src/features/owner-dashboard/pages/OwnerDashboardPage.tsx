import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { propertyService, resolveMediaUrl } from '@features/properties/services';
import {
  LISTING_PURPOSE_OPTIONS,
  PROPERTY_STATUS_LABELS,
  type OwnerStats,
  type PropertyInquiryItem,
  type PropertyItem,
} from '@features/properties/types';

const STATUS_OPTIONS: PropertyStatus[] = [
  'DRAFT',
  'PENDING',
  'PUBLISHED',
  'REJECTED',
  'INACTIVE',
];

export function OwnerDashboardPage(): React.ReactElement {
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [propertiesData, setPropertiesData] = useState<PaginatedResult<PropertyItem> | null>(null);
  const [allInquiries, setAllInquiries] = useState<PaginatedResult<PropertyInquiryItem> | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries'>('listings');
  const [page, setPage] = useState(1);
  const [inquiriesPage, setInquiriesPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<PropertyItem | null>(null);
  const [inquiriesTarget, setInquiriesTarget] = useState<PropertyItem | null>(null);
  const [propertyInquiries, setPropertyInquiries] = useState<PropertyInquiryItem[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, propsRes] = await Promise.all([
        propertyService.getOwnerStats(),
        propertyService.listMine({
          page,
          limit: 10,
          search: search || undefined,
          status: statusFilter || undefined,
          purpose: purposeFilter || undefined,
        }),
      ]);
      setStats(statsRes);
      setPropertiesData(propsRes);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load owner dashboard.',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, purposeFilter]);

  const loadAllInquiries = useCallback(async () => {
    setLoadingInquiries(true);
    try {
      const res = await propertyService.listOwnerInquiries({ page: inquiriesPage, limit: 15 });
      setAllInquiries(res);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load inquiries.',
      });
    } finally {
      setLoadingInquiries(false);
    }
  }, [inquiriesPage]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (activeTab === 'inquiries') {
      void loadAllInquiries();
    }
  }, [activeTab, loadAllInquiries]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);
    try {
      await propertyService.remove(deleteTarget.id);
      setFeedback({ type: 'success', message: `Deleted "${deleteTarget.title}".` });
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to delete property.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (property: PropertyItem) => {
    setBusyId(property.id);
    setFeedback(null);
    try {
      const targetStatus: PropertyStatus =
        property.status === 'PUBLISHED' || property.status === 'PENDING'
          ? 'INACTIVE'
          : 'PUBLISHED';
      const updated = await propertyService.updateStatus(property.id, targetStatus);
      setFeedback({
        type: 'success',
        message: `Listing "${property.title}" is now ${PROPERTY_STATUS_LABELS[updated.status]}.`,
      });
      await loadDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not update listing status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitDraft = async (property: PropertyItem) => {
    setBusyId(property.id);
    setFeedback(null);
    try {
      await propertyService.submitForReview(property.id);
      setFeedback({
        type: 'success',
        message: `"${property.title}" was submitted for admin review.`,
      });
      await loadDashboard();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Could not submit property for review.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const openPropertyInquiries = async (property: PropertyItem) => {
    setInquiriesTarget(property);
    setLoadingInquiries(true);
    try {
      const res = await propertyService.getPropertyInquiries(property.id, { page: 1, limit: 50 });
      setPropertyInquiries(res.items);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load property inquiries.',
      });
      setPropertyInquiries([]);
    } finally {
      setLoadingInquiries(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Owner Dashboard</h1>
          <p>Track listing performance, manage submissions, and review buyer inquiries.</p>
        </div>
        <Link to="/properties/new">
          <Button>+ Add New Property</Button>
        </Link>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      {stats && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total Listings</div>
            <div className="kpi-value">{stats.total}</div>
            <div className="kpi-hint">
              {stats.draft} draft · {stats.inactive} inactive
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Published</div>
            <div className="kpi-value">{stats.published}</div>
            <div className="kpi-hint">Visible in public search</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Pending Review</div>
            <div className="kpi-value">{stats.pending}</div>
            <div className="kpi-hint">Awaiting admin approval</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Rejected</div>
            <div className="kpi-value">{stats.rejected}</div>
            <div className="kpi-hint">Edit &amp; resubmit anytime</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Inquiries</div>
            <div className="kpi-value">{stats.totalInquiries}</div>
            <div className="kpi-hint">Across all your listings</div>
          </div>
        </div>
      )}

      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'listings' ? 'active' : ''}`}
          onClick={() => setActiveTab('listings')}
        >
          My Properties
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'inquiries' ? 'active' : ''}`}
          onClick={() => setActiveTab('inquiries')}
        >
          Related Inquiries {stats ? `(${stats.totalInquiries})` : ''}
        </button>
      </div>

      {activeTab === 'listings' && (
        <Card>
          <div className="toolbar">
            <Input
              placeholder="Search title, city, or district..."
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
                ...STATUS_OPTIONS.map((s) => ({ value: s, label: PROPERTY_STATUS_LABELS[s] })),
              ]}
            />
            <Select
              value={purposeFilter}
              onChange={(e) => {
                setPage(1);
                setPurposeFilter(e.target.value);
              }}
              options={[{ value: '', label: 'Sale & Rent' }, ...LISTING_PURPOSE_OPTIONS]}
            />
            <Button variant="secondary" onClick={() => void loadDashboard()}>
              Refresh
            </Button>
          </div>

          {loading ? (
            <Spinner label="Loading your properties..." />
          ) : !propertiesData || propertiesData.items.length === 0 ? (
            <EmptyState
              title="No properties found"
              description="Click 'Add New Property' to submit your first listing."
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Type / Purpose</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Inquiries</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {propertiesData.items.map((item) => {
                      const primaryImage =
                        item.images?.find((img) => img.isPrimary) ?? item.images?.[0];
                      const canDeactivate =
                        item.status === 'PUBLISHED' || item.status === 'PENDING';
                      const canActivate = item.status === 'INACTIVE';
                      const canSubmit = item.status === 'DRAFT' || item.status === 'REJECTED';

                      return (
                        <tr key={item.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              {primaryImage ? (
                                <img
                                  src={resolveMediaUrl(primaryImage.url)}
                                  alt={item.title}
                                  className="table-thumb"
                                />
                              ) : (
                                <div className="table-thumb placeholder">No img</div>
                              )}
                              <div>
                                <strong>{item.title}</strong>
                                <div style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                                  {[item.city, item.district].filter(Boolean).join(', ') ||
                                    'Location pending'}
                                </div>
                                {item.status === 'REJECTED' && item.moderationNote && (
                                  <div style={{ color: 'var(--danger)', fontSize: '0.74rem' }}>
                                    Reason: {item.moderationNote}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            {item.propertyType}
                            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                              {item.purpose}
                            </div>
                          </td>
                          <td>
                            {item.price !== null
                              ? `${formatCurrency(item.price)} ${item.currency}`
                              : '—'}
                          </td>
                          <td>
                            <Badge tone={statusTone(item.status)}>
                              {PROPERTY_STATUS_LABELS[item.status]}
                            </Badge>
                          </td>
                          <td>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => void openPropertyInquiries(item)}
                            >
                              View ({item._count?.inquiries ?? 0})
                            </Button>
                          </td>
                          <td>
                            <div className="action-group">
                              <Link to={`/properties/${item.id}/edit`}>
                                <Button size="sm" variant="secondary">
                                  Edit
                                </Button>
                              </Link>
                              {canSubmit && (
                                <Button
                                  size="sm"
                                  disabled={busyId === item.id}
                                  onClick={() => void handleSubmitDraft(item)}
                                >
                                  Submit
                                </Button>
                              )}
                              {canDeactivate && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={busyId === item.id}
                                  onClick={() => void handleToggleActive(item)}
                                >
                                  Deactivate
                                </Button>
                              )}
                              {canActivate && (
                                <Button
                                  size="sm"
                                  disabled={busyId === item.id}
                                  onClick={() => void handleToggleActive(item)}
                                >
                                  Activate
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={busyId === item.id}
                                onClick={() => setDeleteTarget(item)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination meta={propertiesData.meta} onPageChange={setPage} />
            </>
          )}
        </Card>
      )}

      {activeTab === 'inquiries' && (
        <Card title="Inquiries on Your Properties">
          {loadingInquiries ? (
            <Spinner label="Loading inquiries..." />
          ) : !allInquiries || allInquiries.items.length === 0 ? (
            <EmptyState
              title="No inquiries yet"
              description="When buyers submit inquiries on your published listings, they will appear here."
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Sender</th>
                      <th>Message</th>
                      <th>Status</th>
                      <th>Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allInquiries.items.map((inq) => (
                      <tr key={inq.id}>
                        <td>
                          <strong>{inq.property.title}</strong>
                          <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                            {inq.property.city || '—'}
                          </div>
                        </td>
                        <td>
                          {inq.sender.fullName}
                          <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                            {inq.contact || inq.sender.phone || inq.sender.email}
                          </div>
                        </td>
                        <td style={{ maxWidth: 320 }}>{inq.message}</td>
                        <td>
                          <Badge tone={statusTone(inq.status)}>{inq.status}</Badge>
                        </td>
                        <td>{formatDateTime(inq.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={allInquiries.meta} onPageChange={setInquiriesPage} />
            </>
          )}
        </Card>
      )}

      {deleteTarget && (
        <Modal
          title="Delete Property Listing"
          onClose={() => setDeleteTarget(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleDeleteConfirm()}
              >
                {busyId === deleteTarget.id ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>
            Are you sure you want to permanently delete{' '}
            <strong>{deleteTarget.title}</strong> and all associated uploaded images? This action
            cannot be undone.
          </p>
        </Modal>
      )}

      {inquiriesTarget && (
        <Modal
          title={`Inquiries — ${inquiriesTarget.title}`}
          onClose={() => setInquiriesTarget(null)}
        >
          {loadingInquiries ? (
            <Spinner label="Loading inquiries..." />
          ) : propertyInquiries.length === 0 ? (
            <EmptyState title="No inquiries for this property yet" />
          ) : (
            <div className="form-stack">
              {propertyInquiries.map((inq) => (
                <div className="summary-section" key={inq.id}>
                  <div className="summary-header">
                    <strong>{inq.sender.fullName}</strong>
                    <Badge tone={statusTone(inq.status)}>{inq.status}</Badge>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '0.88rem' }}>{inq.message}</p>
                  <small style={{ color: 'var(--muted)' }}>
                    Contact: {inq.contact || inq.sender.phone || inq.sender.email} ·{' '}
                    {formatDateTime(inq.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
