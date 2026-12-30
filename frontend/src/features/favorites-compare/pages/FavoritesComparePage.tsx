import React, { useState } from 'react';
import {
  ComparisonPicker,
  FavoritesSection,
  PropertyCompareTable,
} from '../components';
import { useFavorites, usePropertyComparison } from '../hooks';
import '../styles/favoritesCompare.css';

type ActiveTab = 'favorites' | 'compare';

export function FavoritesComparePage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ActiveTab>('favorites');
  const favorites = useFavorites();
  const comparison = usePropertyComparison();

  const compareFull = comparison.selected.length >= comparison.maxProperties;

  return (
    <main className="fc-page">
      <header className="fc-header">
        <div>
          <h1 className="fc-title">المفضلة ومقارنة العقارات</h1>
          <p className="fc-subtitle">
            إدارة العقارات المحفوظة في حسابك ومقارنة ما يصل إلى{' '}
            {comparison.maxProperties} عقارات جنباً إلى جنب باستخدام البيانات
            الفعلية من النظام.
          </p>
        </div>
      </header>

      <div className="fc-tabs" role="tablist" aria-label="أقسام الصفحة">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'favorites'}
          className={`fc-tab ${
            activeTab === 'favorites' ? 'fc-tab--active' : ''
          }`}
          onClick={() => setActiveTab('favorites')}
        >
          العقارات المفضلة ({favorites.items.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'compare'}
          className={`fc-tab ${activeTab === 'compare' ? 'fc-tab--active' : ''}`}
          onClick={() => setActiveTab('compare')}
        >
          مقارنة العقارات ({comparison.selected.length}/{comparison.maxProperties})
        </button>
      </div>

      {activeTab === 'favorites' ? (
        <FavoritesSection
          items={favorites.items}
          loading={favorites.loading}
          error={favorites.error}
          mutatingIds={favorites.mutatingIds}
          selectedCompareIds={comparison.selectedIds}
          compareFull={compareFull}
          propertyDetailsAvailable={favorites.propertyDetailsAvailable}
          onRemoveFavorite={(propertyId) =>
            void favorites.removeFavorite(propertyId)
          }
          onAddToCompare={(property) => comparison.addProperty(property)}
          onRemoveFromCompare={(propertyId) =>
            comparison.removeProperty(propertyId)
          }
          onRetry={() => void favorites.refreshFavorites()}
        />
      ) : (
        <>
          <ComparisonPicker
            catalog={comparison.catalog}
            loading={comparison.catalogLoading}
            error={comparison.catalogError}
            selectedIds={comparison.selectedIds}
            compareFull={compareFull}
            maxProperties={comparison.maxProperties}
            selectedCount={comparison.selected.length}
            onSearch={(query) => void comparison.loadCatalog(query)}
            onAddProperty={comparison.addProperty}
            onRemoveProperty={comparison.removeProperty}
          />
          <PropertyCompareTable
            properties={comparison.selected}
            metrics={comparison.metrics}
            notice={comparison.notice}
            onRemove={comparison.removeProperty}
            onClearAll={comparison.clearAll}
            onDismissNotice={comparison.clearNotice}
          />
        </>
      )}
    </main>
  );
}
