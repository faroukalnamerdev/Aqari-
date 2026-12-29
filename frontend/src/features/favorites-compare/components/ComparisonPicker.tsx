import React, { useEffect, useState } from 'react';
import type { PropertySummary } from '../types';

export interface ComparisonPickerProps {
  catalog: PropertySummary[];
  loading: boolean;
  error: string | null;
  selectedIds: Set<string>;
  compareFull: boolean;
  maxProperties: number;
  selectedCount: number;
  onSearch: (query?: string) => void;
  onAddProperty: (property: PropertySummary) => void;
  onRemoveProperty: (propertyId: string) => void;
}

export function ComparisonPicker({
  catalog,
  loading,
  error,
  selectedIds,
  compareFull,
  maxProperties,
  selectedCount,
  onSearch,
  onAddProperty,
  onRemoveProperty,
}: ComparisonPickerProps): React.ReactElement {
  const [query, setQuery] = useState('');

  useEffect(() => {
    onSearch();
    // Load initial property catalog once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <section className="fc-section-card" aria-label="اختيار عقارات للمقارنة">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '0.75rem',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
          اختيار عقارات من قاعدة البيانات للمقارنة
        </h2>
        <span className="fc-card-meta">
          المحدد: {selectedCount} / {maxProperties}
        </span>
      </div>

      <form className="fc-search-row" onSubmit={handleSubmit}>
        <input
          type="search"
          className="fc-input"
          placeholder="ابحث بالمدينة أو الحي أو عنوان العقار..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          className="fc-btn fc-btn--primary"
          disabled={loading}
        >
          {loading ? 'جاري البحث...' : 'بحث'}
        </button>
      </form>

      {error && (
        <div className="fc-alert fc-alert--warning" role="alert">
          تعذر تحميل قائمة العقارات من واجهة العقارات الحالية (`GET /api/v1/properties`):{' '}
          {error}
        </div>
      )}

      {!loading && !error && catalog.length === 0 && (
        <p className="fc-subtitle">
          لا توجد عقارات مطابقة للعرض حالياً. يمكنك أيضاً اختيار العقارات مباشرة
          من تبويب المفضلة.
        </p>
      )}

      {!loading && catalog.length > 0 && (
        <div className="fc-grid">
          {catalog.slice(0, 9).map((property) => {
            const isSelected = selectedIds.has(property.id);
            return (
              <div key={property.id} className="fc-card">
                <div className="fc-card-body">
                  <h3 className="fc-card-title">
                    {property.title ?? `عقار #${property.id}`}
                  </h3>
                  <div className="fc-card-meta">
                    {[property.city, property.location]
                      .filter(Boolean)
                      .join(' — ') || 'الموقع غير محدد'}
                  </div>
                  <div className="fc-card-price">
                    {typeof property.price === 'number'
                      ? `${property.price.toLocaleString('ar-EG')} ${property.currency ?? ''}`.trim()
                      : 'السعر غير متاح'}
                  </div>
                  <div className="fc-card-actions">
                    {isSelected ? (
                      <button
                        type="button"
                        className="fc-btn fc-btn--secondary"
                        onClick={() => onRemoveProperty(property.id)}
                      >
                        ✓ محدد (إزالة)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="fc-btn fc-btn--primary"
                        disabled={compareFull}
                        onClick={() => onAddProperty(property)}
                      >
                        إضافة للمقارنة
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
