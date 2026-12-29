import React from 'react';
import { BuildingIcon, EyeIcon, MapPinIcon, SearchIcon } from '@shared/components';
import { formatCurrencySAR } from '@shared/services/apiClient';
import type { ProjectStatus } from '@shared/types';
import type { DevelopmentProject } from '../types';

interface ProjectPortfolioSectionProps {
  projects: DevelopmentProject[];
  total: number;
  search: string;
  onSearchChange: (val: string) => void;
  filter: string;
  onFilterChange: (val: string) => void;
  viewMode: 'table' | 'cards';
  onViewModeChange: (mode: 'table' | 'cards') => void;
  saving: boolean;
  onView: (project: DevelopmentProject) => void;
  onEdit: (project: DevelopmentProject) => void;
  onChangeStatus: (projectId: string, status: ProjectStatus) => void;
  onDelete: (projectId: string) => void;
}

const statusMeta: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'منشور • ACTIVE', cls: 'published' },
  READY: { label: 'جاهز • READY', cls: 'published' },
  UNDER_CONSTRUCTION: { label: 'قيد الإنشاء', cls: 'info' },
  SOLD_OUT: { label: 'مباع بالكامل', cls: 'inactive' },
  PENDING: { label: 'قيد المراجعة • PENDING', cls: 'pending' },
  DRAFT: { label: 'مسودة • DRAFT', cls: 'draft' },
  PLANNING: { label: 'تخطيط • PLANNING', cls: 'draft' },
  REJECTED: { label: 'مرفوض • REJECTED', cls: 'rejected' },
  INACTIVE: { label: 'غير نشط • INACTIVE', cls: 'inactive' },
  ARCHIVED: { label: 'مؤرشف • ARCHIVED', cls: 'inactive' },
};

const filterTabs = [
  { id: 'ALL', label: 'الكل' },
  { id: 'DRAFT_PENDING', label: 'مسودة / قيد المراجعة' },
  { id: 'PUBLISHED', label: 'منشور' },
  { id: 'REJECTED', label: 'مرفوض' },
  { id: 'INACTIVE', label: 'غير نشط' },
];

export function ProjectPortfolioSection({
  projects,
  total,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  viewMode,
  onViewModeChange,
  saving,
  onView,
  onEdit,
  onChangeStatus,
  onDelete,
}: ProjectPortfolioSectionProps): React.ReactElement {
  return (
    <section className="aq-card" aria-label="إدارة المشاريع ومخزون الوحدات">
      <div className="aq-section-head">
        <div>
          <h3>إدارة المشاريع ومخزون الوحدات</h3>
          <p>تصفية المشاريع حسب حالة النشر وتنفيذ الإجراءات السريعة على المحفظة والوحدات.</p>
        </div>

        <div className="aq-tabs">
          <button
            type="button"
            className={`aq-tab ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => onViewModeChange('table')}
          >
            جدول
          </button>
          <button
            type="button"
            className={`aq-tab ${viewMode === 'cards' ? 'active' : ''}`}
            onClick={() => onViewModeChange('cards')}
          >
            بطاقات المحفظة
          </button>
        </div>
      </div>

      <div className="aq-toolbar">
        <div className="aq-tabs" role="tablist">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`aq-tab ${filter === tab.id ? 'active' : ''}`}
              onClick={() => onFilterChange(tab.id)}
            >
              {tab.id === 'ALL' ? `${tab.label} (${total})` : tab.label}
            </button>
          ))}
        </div>

        <label className="aq-search">
          <SearchIcon size={16} />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث باسم المشروع أو رمز الوحدة..."
          />
        </label>
      </div>

      {projects.length === 0 ? (
        <div className="aq-empty">لا توجد مشاريع مطابقة للتصفية الحالية. ابدأ بإضافة مشروع جديد.</div>
      ) : viewMode === 'table' ? (
        <div className="aq-table-wrap">
          <table className="aq-table">
            <thead>
              <tr>
                <th>المشروع / الموقع</th>
                <th>المخزون والسعر</th>
                <th>الحالة</th>
                <th>إجراءات سريعة</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((proj) => {
                const st = statusMeta[proj.status] ?? { label: proj.status, cls: 'draft' };
                const isInactive = proj.status === 'INACTIVE' || proj.status === 'ARCHIVED';
                return (
                  <tr key={proj.id}>
                    <td>
                      <span className="aq-row-title">{proj.name}</span>
                      <span className={`aq-row-sub ${proj.status === 'REJECTED' ? 'danger' : ''}`}>
                        {proj.reviewNotes
                          ? `ملاحظة المراجع: ${proj.reviewNotes} • كود ${proj.code}`
                          : `${proj.location} • كود ${proj.code}`}
                      </span>
                    </td>
                    <td>
                      <strong>{formatCurrencySAR(proj.startingPrice)}</strong>
                      <span className="aq-row-sub">
                        {proj.availableUnits} من {proj.totalUnits} وحدة متاحة • {proj.propertyCount} عقار مرتبط
                      </span>
                    </td>
                    <td>
                      <span className={`aq-badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td>
                      <div className="aq-row-actions">
                        <button
                          type="button"
                          className="aq-btn aq-btn-outline aq-btn-sm"
                          onClick={() => onView(proj)}
                        >
                          <EyeIcon size={13} />
                          عرض / الوحدات
                        </button>
                        <button
                          type="button"
                          className="aq-btn aq-btn-outline aq-btn-sm"
                          onClick={() => onEdit(proj)}
                        >
                          تعديل
                        </button>
                        {(proj.status === 'DRAFT' ||
                          proj.status === 'PLANNING' ||
                          proj.status === 'REJECTED') && (
                          <button
                            type="button"
                            className="aq-btn aq-btn-teal-outline aq-btn-sm"
                            disabled={saving}
                            onClick={() => onChangeStatus(proj.id, 'PENDING')}
                          >
                            إرسال للمراجعة
                          </button>
                        )}
                        <button
                          type="button"
                          className="aq-btn aq-btn-outline aq-btn-sm"
                          disabled={saving}
                          onClick={() =>
                            onChangeStatus(proj.id, isInactive ? 'PENDING' : 'INACTIVE')
                          }
                        >
                          {isInactive ? 'إعادة التفعيل' : 'إيقاف الظهور'}
                        </button>
                        <button
                          type="button"
                          className="aq-btn aq-btn-danger-outline aq-btn-sm"
                          disabled={saving}
                          onClick={() => {
                            if (window.confirm(`هل أنت متأكد من حذف مشروع "${proj.name}"؟`)) {
                              onDelete(proj.id);
                            }
                          }}
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="aq-project-grid">
          {projects.map((proj) => {
            const st = statusMeta[proj.status] ?? { label: proj.status, cls: 'draft' };
            return (
              <article key={proj.id} className="aq-project-card">
                <div className="aq-project-cover">
                  {proj.imageUrl ? (
                    <img src={proj.imageUrl} alt={proj.name} />
                  ) : (
                    <BuildingIcon size={40} />
                  )}
                  <span className={`aq-badge ${st.cls} aq-project-cover-badge`}>
                    {st.label}
                  </span>
                </div>
                <div className="aq-project-card-body">
                  <h4>{proj.name}</h4>
                  <span className="aq-row-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPinIcon size={13} />
                    {proj.location}
                  </span>
                  <p>{proj.description || 'لا يوجد وصف تفصيلي مضاف للمشروع.'}</p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12.5,
                      paddingTop: 8,
                      marginTop: 'auto',
                      borderTop: '1px solid var(--aq-border)',
                    }}
                  >
                    <strong>{proj.propertyCount} عقارات مرتبطة</strong>
                    <span>{formatCurrencySAR(proj.startingPrice)}</span>
                  </div>
                  <div className="aq-row-actions" style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="aq-btn aq-btn-primary aq-btn-sm"
                      onClick={() => onView(proj)}
                    >
                      إدارة المشروع
                    </button>
                    <button
                      type="button"
                      className="aq-btn aq-btn-outline aq-btn-sm"
                      onClick={() => onEdit(proj)}
                    >
                      تعديل
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
