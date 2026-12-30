import React from 'react';
import type { ComparisonMetrics, PropertySummary } from '../types';

export interface PropertyCompareTableProps {
  properties: PropertySummary[];
  metrics: ComparisonMetrics;
  notice: string | null;
  onRemove: (propertyId: string) => void;
  onClearAll: () => void;
  onDismissNotice: () => void;
}

function formatPrice(
  price?: number | null,
  currency?: string | null,
): string {
  if (typeof price !== 'number' || !Number.isFinite(price)) {
    return 'غير متاح';
  }
  const code = currency ?? '';
  if (!code) {
    return price.toLocaleString('ar-EG');
  }
  try {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${price.toLocaleString('ar-EG')} ${code}`;
  }
}

function formatPricePerSqm(property: PropertySummary): string {
  if (
    typeof property.price !== 'number' ||
    typeof property.areaSqm !== 'number' ||
    property.areaSqm <= 0
  ) {
    return 'غير متاح';
  }
  const perSqm = Math.round(property.price / property.areaSqm);
  return `${formatPrice(perSqm, property.currency)} / م²`;
}

export function PropertyCompareTable({
  properties,
  metrics,
  notice,
  onRemove,
  onClearAll,
  onDismissNotice,
}: PropertyCompareTableProps): React.ReactElement {
  return (
    <section aria-label="جدول مقارنة العقارات">
      {notice && (
        <div className="fc-alert fc-alert--warning" role="status">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              className="fc-btn fc-btn--secondary"
              onClick={onDismissNotice}
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {metrics.hasMixedCurrencies && (
        <div className="fc-alert fc-alert--warning" role="note">
          تتضمن العقارات المختارة عملات مختلفة ({metrics.currencies.join('، ')}).
          لا يتم تحويل العملات تلقائياً لضمان دقة المقارنة.
        </div>
      )}

      {properties.length === 0 ? (
        <div className="fc-empty-box">
          <h3 style={{ margin: '0 0 0.5rem' }}>لم يتم اختيار عقارات للمقارنة</h3>
          <p className="fc-subtitle">
            اختر حتى 3 عقارات من قائمة المفضلة أو من البحث أعلاه لبدء المقارنة
            جنباً إلى جنب.
          </p>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.85rem',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              جدول المقارنة ({properties.length} / 3)
            </h2>
            <button
              type="button"
              className="fc-btn fc-btn--danger"
              onClick={onClearAll}
            >
              مسح الكل
            </button>
          </div>

          <div className="fc-table-wrap">
            <table className="fc-compare-table">
              <thead>
                <tr>
                  <th className="fc-compare-label">المعيار</th>
                  {properties.map((property) => (
                    <th key={property.id}>
                      <div style={{ marginBottom: '0.5rem' }}>
                        {property.title ?? `عقار #${property.id}`}
                      </div>
                      <button
                        type="button"
                        className="fc-btn fc-btn--danger"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
                        onClick={() => onRemove(property.id)}
                      >
                        إزالة
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="fc-compare-label">السعر والعملة</td>
                  {properties.map((property) => {
                    const isBest = metrics.minPricePropertyIds.includes(
                      property.id,
                    );
                    return (
                      <td
                        key={property.id}
                        className={isBest ? 'fc-highlight-best' : undefined}
                      >
                        {formatPrice(property.price, property.currency)}
                        {isBest && (
                          <span className="fc-pill-best">الأقل سعراً</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                <tr>
                  <td className="fc-compare-label">سعر المتر التقريبي</td>
                  {properties.map((property) => (
                    <td key={property.id}>{formatPricePerSqm(property)}</td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">المساحة</td>
                  {properties.map((property) => {
                    const isLargest = metrics.maxAreaPropertyIds.includes(
                      property.id,
                    );
                    return (
                      <td
                        key={property.id}
                        className={isLargest ? 'fc-highlight-best' : undefined}
                      >
                        {typeof property.areaSqm === 'number'
                          ? `${property.areaSqm} م²`
                          : 'غير متاح'}
                        {isLargest && (
                          <span className="fc-pill-best">الأكبر مساحة</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                <tr>
                  <td className="fc-compare-label">الغرف</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {typeof property.rooms === 'number'
                        ? property.rooms
                        : 'غير متاح'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">الحمامات</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {typeof property.bathrooms === 'number'
                        ? property.bathrooms
                        : 'غير متاح'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">الموقع</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {[property.city, property.location]
                        .filter(Boolean)
                        .join(' — ') || 'غير متاح'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">نوع العقار</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {property.propertyType ?? 'غير متاح'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">حالة التشطيب</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {property.finishingCondition ?? 'غير متاح'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="fc-compare-label">المرافق</td>
                  {properties.map((property) => (
                    <td key={property.id}>
                      {metrics.allFacilities.length === 0 ? (
                        <span className="fc-cross">لا توجد بيانات مرافق</span>
                      ) : (
                        <ul
                          style={{
                            listStyle: 'none',
                            padding: 0,
                            margin: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.25rem',
                          }}
                        >
                          {metrics.allFacilities.map((facility) => {
                            const hasFacility = (
                              property.facilities ?? []
                            ).some(
                              (f) => f.toLowerCase() === facility.toLowerCase(),
                            );
                            return (
                              <li key={facility}>
                                <span
                                  className={
                                    hasFacility ? 'fc-check' : 'fc-cross'
                                  }
                                >
                                  {hasFacility ? '✓' : '—'}
                                </span>{' '}
                                {facility}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
