import React from 'react';
import { EyeIcon, InfoIcon, SearchIcon, SparklesIcon } from '@shared/components';
import { formatCurrencySAR } from '@shared/services/apiClient';
import type { PropertyStatus } from '@shared/types';
import type { BrokerProperty } from '../types';

interface BrokerPropertiesTableProps {
  properties: BrokerProperty[];
  total: number;
  search: string;
  onSearchChange: (value: string) => void;
  filter: string;
  onFilterChange: (value: string) => void;
  saving: boolean;
  onView: (property: BrokerProperty) => void;
  onEdit: (property: BrokerProperty) => void;
  onChangeStatus: (propertyId: string, status: PropertyStatus) => void;
  aiDisclaimer?: string;
}

const statusMap: Record<string, { label: string; cls: string }> = {
  PUBLISHED: { label: 'منشور', cls: 'published' },
  PENDING: { label: 'قيد المراجعة', cls: 'pending' },
  PAUSED: { label: 'متوقف مؤقتاً', cls: 'inactive' },
  DRAFT: { label: 'مسودة', cls: 'draft' },
  REJECTED: { label: 'مرفوض', cls: 'rejected' },
  INACTIVE: { label: 'غير نشط', cls: 'inactive' },
  ARCHIVED: { label: 'مؤرشف', cls: 'inactive' },
};

const filterTabs = [
  { id: 'ALL', label: 'الكل' },
  { id: 'PUBLISHED', label: 'منشور' },
  { id: 'PENDING', label: 'قيد المراجعة' },
  { id: 'AI_RECOMMENDED', label: 'توصيات المطابقة الذكية' },
];

export function BrokerPropertiesTable({
  properties,
  total,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  saving,
  onView,
  onEdit,
  onChangeStatus,
  aiDisclaimer,
}: BrokerPropertiesTableProps): React.ReactElement {
  return (
    <section className="aq-card" aria-label="إدارة العقارات واستفسارات العملاء">
      <div className="aq-section-head">
        <div>
          <h3>إدارة العقارات واستفسارات العملاء</h3>
          <p>متابعة حالة الإعلانات العقارية، التفاعل مع العملاء، ومراجعة توصيات المطابقة الذكية.</p>
        </div>
        <span className="aq-badge ai">
          <InfoIcon size={13} />
          {aiDisclaimer || 'ملاحظة: شارات المطابقة الذكية هي اقتراح غير ملزم لدعم قرار الوسيط فقط'}
        </span>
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
            placeholder="ابحث باسم العقار، الحي، أو العميل..."
          />
        </label>
      </div>

      {properties.length === 0 ? (
        <div className="aq-empty">لا توجد عقارات مطابقة لخيارات البحث والتصفية الحالية.</div>
      ) : (
        <div className="aq-table-wrap">
          <table className="aq-table">
            <thead>
              <tr>
                <th>العقار / العميل المحتمل</th>
                <th>السعر / الميزانية</th>
                <th>الحالة</th>
                <th>توصية الذكاء الاصطناعي</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((prop) => {
                const st = statusMap[prop.status] ?? { label: prop.status, cls: 'draft' };
                const latestInquiry = prop.inquiries?.[0];
                return (
                  <tr key={prop.id}>
                    <td>
                      <span className="aq-row-title">{prop.title}</span>
                      <span className="aq-row-sub">
                        {latestInquiry
                          ? `استفسار نشط: ${latestInquiry.clientName} • كود ${prop.code}`
                          : `${prop.district ? `${prop.district}، ` : ''}${prop.city} • كود ${prop.code}`}
                      </span>
                    </td>
                    <td>
                      <strong>{formatCurrencySAR(prop.price)}</strong>
                    </td>
                    <td>
                      <span className={`aq-badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td>
                      {prop.aiMatchScore != null ? (
                        <span className="aq-badge ai">
                          <SparklesIcon size={13} />
                          {prop.aiMatchNote || `مطابقة ${prop.aiMatchScore}% • اقتراح غير ملزم`}
                        </span>
                      ) : (
                        <span className="aq-row-sub">لا توجد توصية نشطة</span>
                      )}
                    </td>
                    <td>
                      <div className="aq-row-actions">
                        <button
                          type="button"
                          className="aq-btn aq-btn-outline aq-btn-sm"
                          onClick={() => onView(prop)}
                          title="عرض التفاصيل"
                        >
                          <EyeIcon size={13} />
                          عرض
                        </button>
                        <button
                          type="button"
                          className="aq-btn aq-btn-outline aq-btn-sm"
                          onClick={() => onEdit(prop)}
                        >
                          تعديل
                        </button>
                        {prop.status === 'PAUSED' ? (
                          <button
                            type="button"
                            className="aq-btn aq-btn-teal-outline aq-btn-sm"
                            disabled={saving}
                            onClick={() => onChangeStatus(prop.id, 'PUBLISHED')}
                          >
                            إعادة نشر
                          </button>
                        ) : prop.status !== 'ARCHIVED' ? (
                          <button
                            type="button"
                            className="aq-btn aq-btn-outline aq-btn-sm"
                            disabled={saving}
                            onClick={() => onChangeStatus(prop.id, 'PAUSED')}
                          >
                            إيقاف مؤقت
                          </button>
                        ) : null}
                        {prop.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            className="aq-btn aq-btn-danger-outline aq-btn-sm"
                            disabled={saving}
                            onClick={() => onChangeStatus(prop.id, 'ARCHIVED')}
                          >
                            أرشفة
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
