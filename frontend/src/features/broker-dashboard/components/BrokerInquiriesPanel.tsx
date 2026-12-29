import React from 'react';
import { SearchIcon } from '@shared/components';
import { formatCurrencySAR } from '@shared/services/apiClient';
import type { InquiryStatus } from '@shared/types';
import type { BrokerInquiry } from '../types';

interface BrokerInquiriesPanelProps {
  inquiries: BrokerInquiry[];
  total: number;
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  saving: boolean;
  onUpdateStatus: (inquiryId: string, status: InquiryStatus) => void;
}

const statusOptions: Array<{ value: InquiryStatus; label: string }> = [
  { value: 'NEW', label: 'جديد' },
  { value: 'OPEN', label: 'قيد المتابعة' },
  { value: 'SCHEDULED', label: 'تمت الجدولة' },
  { value: 'FOLLOW_UP', label: 'بانتظار رد العميل' },
  { value: 'CLOSED', label: 'مغلق' },
];

export function BrokerInquiriesPanel({
  inquiries,
  total,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  saving,
  onUpdateStatus,
}: BrokerInquiriesPanelProps): React.ReactElement {
  return (
    <section className="aq-card" aria-label="استفسارات العملاء">
      <div className="aq-section-head">
        <div>
          <h3>استفسارات العملاء ({total})</h3>
          <p>متابعة طلبات المعاينة والاستفسارات الواردة على عقاراتك المُدارة.</p>
        </div>
      </div>

      <div className="aq-toolbar">
        <div className="aq-tabs">
          <button
            type="button"
            className={`aq-tab ${statusFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => onStatusFilterChange('ALL')}
          >
            الكل
          </button>
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`aq-tab ${statusFilter === opt.value ? 'active' : ''}`}
              onClick={() => onStatusFilterChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="aq-search">
          <SearchIcon size={16} />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث باسم العميل أو العقار..."
          />
        </label>
      </div>

      {inquiries.length === 0 ? (
        <div className="aq-empty">لا توجد استفسارات مطابقة حالياً.</div>
      ) : (
        <div className="aq-inquiry-list">
          {inquiries.map((inq) => (
            <article key={inq.id} className="aq-inquiry-item">
              <div>
                <span className="aq-row-title">
                  {inq.clientName}
                  {inq.property ? ` — ${inq.property.title}` : ''}
                </span>
                <span className="aq-row-sub">{inq.message}</span>
                <span className="aq-row-sub">
                  {inq.clientPhone || inq.clientEmail || 'لا توجد بيانات تواصل'}
                  {inq.budget != null ? ` • الميزانية: ${formatCurrencySAR(inq.budget)}` : ''}
                  {inq.financingType ? ` • ${inq.financingType}` : ''}
                </span>
              </div>

              <select
                aria-label={`تغيير حالة استفسار ${inq.clientName}`}
                value={inq.status}
                disabled={saving}
                onChange={(e) => onUpdateStatus(inq.id, e.target.value as InquiryStatus)}
                style={{
                  border: '1px solid var(--aq-border-strong)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  fontSize: 12.5,
                  background: '#fff',
                }}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
