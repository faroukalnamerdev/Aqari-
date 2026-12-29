import React from 'react';
import { ClockIcon } from '@shared/components';
import type { InquiryStatus } from '@shared/types';
import type { DeveloperInquiry } from '../types';

interface DeveloperInquiriesSummaryProps {
  inquiries: DeveloperInquiry[];
  totalInquiries: number;
  avgResponseMinutes: number | null;
  onViewAll?: () => void;
  showStatusEditor?: boolean;
  saving?: boolean;
  onUpdateStatus?: (inquiryId: string, status: InquiryStatus) => void;
}

const statusLabels: Record<InquiryStatus, { label: string; cls: string }> = {
  NEW: { label: 'بانتظار التواصل', cls: 'pending' },
  OPEN: { label: 'قيد المتابعة', cls: 'info' },
  SCHEDULED: { label: 'تمت الجدولة', cls: 'published' },
  FOLLOW_UP: { label: 'متابعة', cls: 'info' },
  CLOSED: { label: 'مغلق', cls: 'inactive' },
};

export function DeveloperInquiriesSummary({
  inquiries,
  totalInquiries,
  avgResponseMinutes,
  onViewAll,
  showStatusEditor = false,
  saving = false,
  onUpdateStatus,
}: DeveloperInquiriesSummaryProps): React.ReactElement {
  return (
    <section className="aq-card" aria-label="ملخص استفسارات المشترين والمستثمرين">
      <div className="aq-section-head">
        <div>
          <h3>ملخص استفسارات المشترين والمستثمرين</h3>
          <p>أحدث طلبات المعاينة وحجز الوحدات الواردة عبر المنصة</p>
        </div>
        {avgResponseMinutes != null && (
          <span className="aq-badge info">
            <ClockIcon size={13} />
            متوسط الرد: {avgResponseMinutes} دقيقة
          </span>
        )}
      </div>

      {inquiries.length === 0 ? (
        <div className="aq-empty">لا توجد استفسارات واردة حالياً.</div>
      ) : (
        <div className="aq-inquiry-list">
          {inquiries.map((inq) => {
            const st = statusLabels[inq.status] ?? statusLabels.NEW;
            return (
              <div key={inq.id} className="aq-inquiry-item">
                <div>
                  <span className="aq-row-title">{inq.clientName}</span>
                  <span className="aq-row-sub">
                    {inq.project?.name || inq.property?.title || 'استفسار عام'}
                    {inq.financingType ? ` • ${inq.financingType}` : ''}
                  </span>
                </div>

                {showStatusEditor && onUpdateStatus ? (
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
                    {Object.entries(statusLabels).map(([val, meta]) => (
                      <option key={val} value={val}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className={`aq-badge ${st.cls}`}>{st.label}</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {onViewAll && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--aq-border)',
          }}
        >
          <span className="aq-row-sub">إجمالي الاستفسارات المسجلة: {totalInquiries} استفسار</span>
          <button type="button" className="aq-btn aq-btn-outline aq-btn-sm" onClick={onViewAll}>
            عرض كل الاستفسارات
          </button>
        </div>
      )}
    </section>
  );
}
