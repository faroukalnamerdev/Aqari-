import React from 'react';
import { CloseIcon, SparklesIcon } from '@shared/components';
import { formatCurrencySAR } from '@shared/services/apiClient';
import type { BrokerPropertyDetail } from '../types';

interface BrokerPropertyDetailModalProps {
  open: boolean;
  loading: boolean;
  detail: BrokerPropertyDetail | null;
  onClose: () => void;
}

export function BrokerPropertyDetailModal({
  open,
  loading,
  detail,
  onClose,
}: BrokerPropertyDetailModalProps): React.ReactElement | null {
  if (!open) return null;

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="تفاصيل العقار">
      <div className="aq-modal wide">
        <div className="aq-modal-header">
          <h3>{detail ? detail.title : 'تفاصيل العقار'}</h3>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          {loading || !detail ? (
            <div className="aq-empty">جاري تحميل تفاصيل العقار...</div>
          ) : (
            <>
              <div className="aq-profile-meta-grid" style={{ paddingTop: 0, borderTop: 0 }}>
                <div>
                  <span className="aq-meta-label">السعر</span>
                  <strong className="aq-meta-value">{formatCurrencySAR(detail.price)}</strong>
                </div>
                <div>
                  <span className="aq-meta-label">الرمز المرجعي</span>
                  <strong className="aq-meta-value">{detail.code}</strong>
                </div>
                <div>
                  <span className="aq-meta-label">الموقع</span>
                  <strong className="aq-meta-value">
                    {detail.district ? `${detail.district}، ` : ''}
                    {detail.city}
                  </strong>
                </div>
                <div>
                  <span className="aq-meta-label">المساحة</span>
                  <strong className="aq-meta-value">
                    {detail.areaSqm ? `${detail.areaSqm} م²` : '—'}
                  </strong>
                </div>
                <div>
                  <span className="aq-meta-label">الغرف / دورات المياه</span>
                  <strong className="aq-meta-value">
                    {detail.bedrooms ?? '—'} غرف • {detail.bathrooms ?? '—'} حمامات
                  </strong>
                </div>
                <div>
                  <span className="aq-meta-label">الحالة</span>
                  <span className="aq-badge outline">{detail.status}</span>
                </div>
              </div>

              {detail.aiMatchScore != null && (
                <div className="aq-banner teal">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <SparklesIcon size={15} />
                    {detail.aiMatchNote || `مطابقة ${detail.aiMatchScore}% • اقتراح غير ملزم`}
                  </span>
                </div>
              )}

              {detail.description && (
                <div>
                  <span className="aq-meta-label">الوصف</span>
                  <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.7 }}>
                    {detail.description}
                  </p>
                </div>
              )}

              <div>
                <h4 style={{ margin: '8px 0 10px', fontSize: 15 }}>
                  استفسارات العملاء المرتبطة ({detail.inquiries?.length ?? 0})
                </h4>
                {!detail.inquiries?.length ? (
                  <div className="aq-empty" style={{ padding: '18px 12px' }}>
                    لا توجد استفسارات مرتبطة بهذا العقار بعد.
                  </div>
                ) : (
                  <div className="aq-inquiry-list">
                    {detail.inquiries.map((inq) => (
                      <div key={inq.id} className="aq-inquiry-item">
                        <div>
                          <span className="aq-row-title">{inq.clientName}</span>
                          <span className="aq-row-sub">{inq.message}</span>
                          <span className="aq-row-sub">
                            {inq.clientPhone || inq.clientEmail || '—'}
                            {inq.budget != null ? ` • الميزانية: ${formatCurrencySAR(inq.budget)}` : ''}
                          </span>
                        </div>
                        <span className="aq-badge info">{inq.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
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
