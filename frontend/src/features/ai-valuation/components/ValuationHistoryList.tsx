import React from 'react';
import {
  LISTING_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type ValuationHistoryResponse,
} from '../types';

export interface ValuationHistoryListProps {
  history: ValuationHistoryResponse | null;
  loading: boolean;
  error: string | null;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

const PROPERTY_TYPE_LABELS = new Map<string, string>(
  PROPERTY_TYPE_OPTIONS.map((o) => [o.value, o.label]),
);
const LISTING_TYPE_LABELS = new Map<string, string>(
  LISTING_TYPE_OPTIONS.map((o) => [o.value, o.label]),
);

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function ValuationHistoryList({
  history,
  loading,
  error,
  onPageChange,
  onRefresh,
}: ValuationHistoryListProps): React.ReactElement {
  return (
    <section className="val-card val-history-section">
      <div className="val-header" style={{ marginBottom: '0.75rem' }}>
        <h2 className="val-card-title" style={{ margin: 0 }}>
          سجل التقييمات السابقة
        </h2>
        <button
          type="button"
          className="val-btn val-btn--ghost"
          onClick={onRefresh}
          disabled={loading}
        >
          تحديث السجل
        </button>
      </div>

      {loading && <div className="val-empty">جاري تحميل سجل التقييمات...</div>}

      {!loading && error && (
        <div className="val-alert val-alert--error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && history && !history.supported && (
        <div className="val-alert val-alert--warning" role="note">
          {history.unavailableReason ??
            'حفظ سجل التقييمات غير مفعل حالياً حتى اكتمال تهيئة قاعدة البيانات.'}
        </div>
      )}

      {!loading && !error && history && history.supported && history.items.length === 0 && (
        <div className="val-empty">لا توجد تقييمات محفوظة في سجلك بعد.</div>
      )}

      {!loading && !error && history && history.supported && history.items.length > 0 && (
        <>
          <div className="val-table-wrap">
            <table className="val-table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>النوع / الغرض</th>
                  <th>الموقع</th>
                  <th>المساحة</th>
                  <th>القيمة التقديرية</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {history.items.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      {PROPERTY_TYPE_LABELS.get(item.propertyType) ??
                        item.propertyType}{' '}
                      •{' '}
                      {LISTING_TYPE_LABELS.get(item.listingType) ??
                        item.listingType}
                    </td>
                    <td>
                      {item.city} — {item.location}
                    </td>
                    <td>{item.areaSqm} م²</td>
                    <td>
                      {item.estimatedPrice !== null
                        ? `${item.estimatedPrice.toLocaleString('ar-EG')} ${item.currency}`
                        : 'غير متاح'}
                    </td>
                    <td>
                      <span
                        className={`val-badge ${
                          item.providerStatus === 'CONNECTED'
                            ? 'val-badge--positive'
                            : 'val-badge--neutral'
                        }`}
                      >
                        {item.providerStatus === 'CONNECTED'
                          ? 'مكتمل (تقديري)'
                          : 'بانتظار ربط المزوّد'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {history.totalPages > 1 && (
            <div className="val-pagination">
              <button
                type="button"
                className="val-btn val-btn--ghost"
                disabled={history.page <= 1}
                onClick={() => onPageChange(history.page - 1)}
              >
                السابق
              </button>
              <span>
                صفحة {history.page} من {history.totalPages} (الإجمالي:{' '}
                {history.total})
              </span>
              <button
                type="button"
                className="val-btn val-btn--ghost"
                disabled={history.page >= history.totalPages}
                onClick={() => onPageChange(history.page + 1)}
              >
                التالي
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
