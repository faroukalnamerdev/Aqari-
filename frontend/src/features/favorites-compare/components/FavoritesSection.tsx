import React from 'react';
import type { FavoriteItem, PropertySummary } from '../types';

export interface FavoritesSectionProps {
  items: FavoriteItem[];
  loading: boolean;
  error: string | null;
  mutatingIds: Set<string>;
  selectedCompareIds: Set<string>;
  compareFull: boolean;
  propertyDetailsAvailable: boolean;
  onRemoveFavorite: (propertyId: string) => void;
  onAddToCompare: (property: PropertySummary) => void;
  onRemoveFromCompare: (propertyId: string) => void;
  onRetry: () => void;
}

function formatPrice(
  price?: number | null,
  currency?: string | null,
): string {
  if (typeof price !== 'number' || !Number.isFinite(price)) {
    return 'السعر غير متاح';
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

export function FavoritesSection({
  items,
  loading,
  error,
  mutatingIds,
  selectedCompareIds,
  compareFull,
  propertyDetailsAvailable,
  onRemoveFavorite,
  onAddToCompare,
  onRemoveFromCompare,
  onRetry,
}: FavoritesSectionProps): React.ReactElement {
  return (
    <section aria-label="العقارات المحفوظة في المفضلة">
      {error && (
        <div className="fc-alert fc-alert--error" role="alert">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <span>{error}</span>
            <button
              type="button"
              className="fc-btn fc-btn--secondary"
              onClick={onRetry}
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {!propertyDetailsAvailable && items.length > 0 && !loading && (
        <div className="fc-alert fc-alert--warning" role="note">
          تم تحميل معرّفات العقارات المحفوظة. سيتم عرض كافة تفاصيل العقارات
          تلقائياً بمجرد توفر خدمة بيانات العقارات (`GET /api/v1/properties`).
        </div>
      )}

      {loading && (
        <div className="fc-empty-box">جاري تحميل العقارات المفضلة...</div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="fc-empty-box">
          <h3 style={{ margin: '0 0 0.5rem' }}>قائمة المفضلة فارغة</h3>
          <p className="fc-subtitle">
            لم تقم بحفظ أي عقارات بعد. تصفح العقارات واضغط على أيقونة الحفظ
            لإضافتها هنا والعودة إليها أو مقارنتها لاحقاً.
          </p>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="fc-grid">
          {items.map((item) => {
            const prop = item.property;
            const isBusy = mutatingIds.has(item.propertyId);
            const isCompared = selectedCompareIds.has(item.propertyId);
            const compareCandidate: PropertySummary = prop ?? {
              id: item.propertyId,
              title: `عقار رقم ${item.propertyId}`,
            };

            return (
              <article key={item.id} className="fc-card">
                {prop?.imageUrl ? (
                  <img
                    className="fc-card-image"
                    src={prop.imageUrl}
                    alt={prop.title ?? `عقار ${item.propertyId}`}
                    loading="lazy"
                  />
                ) : (
                  <div className="fc-card-image-placeholder">
                    لا توجد صورة متاحة
                  </div>
                )}

                <div className="fc-card-body">
                  <h3 className="fc-card-title">
                    {prop?.title ?? `عقار #${item.propertyId}`}
                  </h3>

                  <div className="fc-card-price">
                    {formatPrice(prop?.price, prop?.currency)}
                  </div>

                  <div className="fc-card-meta">
                    {[prop?.city, prop?.location].filter(Boolean).join(' — ') ||
                      'الموقع غير محدد'}
                  </div>

                  <div className="fc-card-meta">
                    {[
                      prop?.propertyType,
                      typeof prop?.areaSqm === 'number'
                        ? `${prop.areaSqm} م²`
                        : null,
                      typeof prop?.rooms === 'number'
                        ? `${prop.rooms} غرف`
                        : null,
                      typeof prop?.bathrooms === 'number'
                        ? `${prop.bathrooms} حمام`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'تفاصيل إضافية غير متاحة حالياً'}
                  </div>

                  <div className="fc-card-actions">
                    {isCompared ? (
                      <button
                        type="button"
                        className="fc-btn fc-btn--secondary"
                        onClick={() => onRemoveFromCompare(item.propertyId)}
                      >
                        ✓ مضاف للمقارنة (إزالة)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="fc-btn fc-btn--primary"
                        disabled={compareFull}
                        onClick={() => onAddToCompare(compareCandidate)}
                        title={
                          compareFull
                            ? 'تم الوصول إلى الحد الأقصى (3 عقارات)'
                            : 'إضافة إلى جدول المقارنة'
                        }
                      >
                        إضافة للمقارنة
                      </button>
                    )}

                    <button
                      type="button"
                      className="fc-btn fc-btn--danger"
                      disabled={isBusy}
                      onClick={() => onRemoveFavorite(item.propertyId)}
                    >
                      {isBusy ? 'جاري الإزالة...' : 'إزالة من المفضلة'}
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
