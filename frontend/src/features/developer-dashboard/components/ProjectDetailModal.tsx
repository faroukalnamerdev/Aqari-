import React, { useEffect, useState } from 'react';
import { CloseIcon, PlusIcon, TrashIcon } from '@shared/components';
import { formatCurrencySAR } from '@shared/services/apiClient';
import type { PropertyType } from '@shared/types';
import type {
  AddProjectPropertyPayload,
  DeveloperInquiry,
  DevelopmentProject,
  ProjectProperty,
} from '../types';

interface ProjectDetailModalProps {
  open: boolean;
  project: DevelopmentProject | null;
  saving: boolean;
  onClose: () => void;
  onLoadDetails: (
    projectId: string,
  ) => Promise<{ properties: ProjectProperty[]; inquiries: DeveloperInquiry[] }>;
  onAddProperty: (projectId: string, payload: AddProjectPropertyPayload) => Promise<unknown>;
  onRemoveProperty: (projectId: string, propertyId: string) => Promise<unknown>;
}

export function ProjectDetailModal({
  open,
  project,
  saving,
  onClose,
  onLoadDetails,
  onAddProperty,
  onRemoveProperty,
}: ProjectDetailModalProps): React.ReactElement | null {
  const [innerTab, setInnerTab] = useState<'properties' | 'inquiries'>('properties');
  const [properties, setProperties] = useState<ProjectProperty[]>([]);
  const [inquiries, setInquiries] = useState<DeveloperInquiry[]>([]);
  const [loading, setLoading] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [propTitle, setPropTitle] = useState('');
  const [propType, setPropType] = useState<PropertyType>('TOWNHOUSE');
  const [propPrice, setPropPrice] = useState('');
  const [propUnitLabel, setPropUnitLabel] = useState('');
  const [propTotalUnits, setPropTotalUnits] = useState('1');
  const [propAvailableUnits, setPropAvailableUnits] = useState('1');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open && project) {
      setInnerTab('properties');
      setShowAddForm(false);
      setLocalError(null);
      setLoading(true);
      onLoadDetails(project.id)
        .then((res) => {
          setProperties(res.properties);
          setInquiries(res.inquiries);
        })
        .catch(() => {
          setProperties([]);
          setInquiries([]);
        })
        .finally(() => setLoading(false));
    }
  }, [open, project, onLoadDetails]);

  if (!open || !project) return null;

  const reload = async () => {
    const res = await onLoadDetails(project.id);
    setProperties(res.properties);
    setInquiries(res.inquiries);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(propPrice);
    if (!propTitle.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setLocalError('عنوان الوحدة والسعر مطلوبان.');
      return;
    }
    setLocalError(null);
    try {
      await onAddProperty(project.id, {
        title: propTitle.trim(),
        type: propType,
        purpose: 'SALE',
        price: numericPrice,
        unitLabel: propUnitLabel.trim() || undefined,
        totalUnits: Number(propTotalUnits) || 1,
        availableUnits: Number(propAvailableUnits) || 0,
      });
      setPropTitle('');
      setPropPrice('');
      setPropUnitLabel('');
      setShowAddForm(false);
      await reload();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر إضافة الوحدة');
    }
  };

  const handleRemove = async (propertyId: string) => {
    await onRemoveProperty(project.id, propertyId);
    await reload();
  };

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="إدارة المشروع">
      <div className="aq-modal wide">
        <div className="aq-modal-header">
          <div>
            <h3>{project.name}</h3>
            <span className="aq-row-sub">
              {project.location} • كود {project.code}
            </span>
          </div>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          <div className="aq-profile-meta-grid" style={{ paddingTop: 0, borderTop: 0 }}>
            <div>
              <span className="aq-meta-label">الحالة</span>
              <span className="aq-badge outline">{project.status}</span>
            </div>
            <div>
              <span className="aq-meta-label">المخزون</span>
              <strong className="aq-meta-value">
                {project.availableUnits} متاحة من أصل {project.totalUnits}
              </strong>
            </div>
            <div>
              <span className="aq-meta-label">السعر الابتدائي</span>
              <strong className="aq-meta-value">{formatCurrencySAR(project.startingPrice)}</strong>
            </div>
          </div>

          {project.description && (
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.7, color: '#334155' }}>
              {project.description}
            </p>
          )}

          <div className="aq-toolbar" style={{ marginBottom: 4 }}>
            <div className="aq-tabs">
              <button
                type="button"
                className={`aq-tab ${innerTab === 'properties' ? 'active' : ''}`}
                onClick={() => setInnerTab('properties')}
              >
                العقارات والوحدات ({properties.length})
              </button>
              <button
                type="button"
                className={`aq-tab ${innerTab === 'inquiries' ? 'active' : ''}`}
                onClick={() => setInnerTab('inquiries')}
              >
                استفسارات المشروع ({inquiries.length})
              </button>
            </div>

            {innerTab === 'properties' && (
              <button
                type="button"
                className="aq-btn aq-btn-primary aq-btn-sm"
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                <PlusIcon size={14} />
                إضافة عقار للمشروع
              </button>
            )}
          </div>

          {localError && <div className="aq-banner error">{localError}</div>}

          {innerTab === 'properties' && showAddForm && (
            <form
              onSubmit={handleAdd}
              style={{
                background: 'var(--aq-surface-subtle)',
                border: '1px solid var(--aq-border)',
                borderRadius: 12,
                padding: 14,
              }}
            >
              <div className="aq-form-grid">
                <div className="aq-field full">
                  <label htmlFor="unit-title">اسم العقار / نموذج الوحدة</label>
                  <input
                    id="unit-title"
                    value={propTitle}
                    onChange={(e) => setPropTitle(e.target.value)}
                    required
                    placeholder="مثال: تاون هاوس نموذج A"
                  />
                </div>
                <div className="aq-field">
                  <label htmlFor="unit-type">النوع</label>
                  <select
                    id="unit-type"
                    value={propType}
                    onChange={(e) => setPropType(e.target.value as PropertyType)}
                  >
                    <option value="TOWNHOUSE">تاون هاوس</option>
                    <option value="VILLA">فيلا</option>
                    <option value="APARTMENT">شقة</option>
                    <option value="DUPLEX">دوبلكس</option>
                    <option value="OFFICE">مكتب</option>
                    <option value="LAND">أرض</option>
                  </select>
                </div>
                <div className="aq-field">
                  <label htmlFor="unit-price">السعر (ر.س)</label>
                  <input
                    id="unit-price"
                    type="number"
                    min={1}
                    value={propPrice}
                    onChange={(e) => setPropPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="aq-field">
                  <label htmlFor="unit-label">رمز النموذج (اختياري)</label>
                  <input
                    id="unit-label"
                    value={propUnitLabel}
                    onChange={(e) => setPropUnitLabel(e.target.value)}
                    placeholder="Model A"
                  />
                </div>
                <div className="aq-field">
                  <label htmlFor="unit-count">عدد الوحدات (الإجمالي / المتاح)</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="unit-count"
                      type="number"
                      min={1}
                      value={propTotalUnits}
                      onChange={(e) => setPropTotalUnits(e.target.value)}
                      style={{ width: '50%' }}
                    />
                    <input
                      type="number"
                      min={0}
                      value={propAvailableUnits}
                      onChange={(e) => setPropAvailableUnits(e.target.value)}
                      style={{ width: '50%' }}
                    />
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="aq-btn aq-btn-outline aq-btn-sm"
                  onClick={() => setShowAddForm(false)}
                >
                  إلغاء
                </button>
                <button type="submit" className="aq-btn aq-btn-primary aq-btn-sm" disabled={saving}>
                  حفظ وإضافة
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="aq-empty">جاري التحميل...</div>
          ) : innerTab === 'properties' ? (
            properties.length === 0 ? (
              <div className="aq-empty">لا توجد عقارات مرتبطة بهذا المشروع بعد.</div>
            ) : (
              <div className="aq-inquiry-list">
                {properties.map((p) => (
                  <div key={p.id} className="aq-inquiry-item">
                    <div>
                      <span className="aq-row-title">{p.title}</span>
                      <span className="aq-row-sub">
                        {formatCurrencySAR(p.price)} • {p.availableUnits}/{p.totalUnits} متاحة • كود{' '}
                        {p.code}
                      </span>
                    </div>
                    <div className="aq-row-actions">
                      <span className="aq-badge outline">{p.status}</span>
                      <button
                        type="button"
                        className="aq-btn aq-btn-danger-outline aq-btn-sm"
                        disabled={saving}
                        onClick={() => void handleRemove(p.id)}
                        title="فصل الوحدة عن المشروع"
                      >
                        <TrashIcon size={13} />
                        إزالة
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : inquiries.length === 0 ? (
            <div className="aq-empty">لا توجد استفسارات مرتبطة بهذا المشروع بعد.</div>
          ) : (
            <div className="aq-inquiry-list">
              {inquiries.map((inq) => (
                <div key={inq.id} className="aq-inquiry-item">
                  <div>
                    <span className="aq-row-title">{inq.clientName}</span>
                    <span className="aq-row-sub">{inq.message}</span>
                    <span className="aq-row-sub">
                      {inq.property?.title ? `${inq.property.title} • ` : ''}
                      {inq.clientPhone || inq.clientEmail || '—'}
                    </span>
                  </div>
                  <span className="aq-badge info">{inq.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="aq-modal-footer">
          <button type="button" className="aq-btn aq-btn-outline" onClick={onClose}>
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
