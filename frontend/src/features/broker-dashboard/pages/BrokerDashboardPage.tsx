import React, { useState } from 'react';
import { BellIcon, MenuIcon, PlusIcon, RefreshIcon } from '@shared/components';
import '@shared/styles/dashboardTokens.css';
import {
  BrokerInquiriesPanel,
  BrokerProfileCard,
  BrokerProfileEditModal,
  BrokerPropertiesTable,
  BrokerPropertyDetailModal,
  BrokerPropertyModal,
  BrokerSidebar,
  BrokerStatsGrid,
} from '../components';
import { useBrokerDashboard } from '../hooks';
import type {
  BrokerNavTab,
  BrokerProperty,
  BrokerPropertyDetail,
  SaveBrokerPropertyPayload,
} from '../types';

export function BrokerDashboardPage(): React.ReactElement {
  const {
    profile,
    stats,
    properties,
    propertiesTotal,
    inquiries,
    inquiriesTotal,
    propertySearch,
    setPropertySearch,
    propertyFilter,
    setPropertyFilter,
    inquirySearch,
    setInquirySearch,
    inquiryFilter,
    setInquiryFilter,
    loading,
    saving,
    error,
    refreshAll,
    handleSaveProfile,
    handleCreateProperty,
    handleUpdateProperty,
    handleFetchPropertyDetail,
    handleUpdateInquiryStatus,
  } = useBrokerDashboard();

  const [activeTab, setActiveTab] = useState<BrokerNavTab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<BrokerProperty | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<BrokerPropertyDetail | null>(null);

  const handleSelectTab = (tab: BrokerNavTab) => {
    setActiveTab(tab);
    if (tab === 'ai-matching') {
      setPropertyFilter('AI_RECOMMENDED');
    } else if (tab === 'properties' && propertyFilter === 'AI_RECOMMENDED') {
      setPropertyFilter('ALL');
    }
  };

  const openNewProperty = () => {
    setEditingProperty(null);
    setPropertyModalOpen(true);
  };

  const openEditProperty = (prop: BrokerProperty) => {
    setEditingProperty(prop);
    setPropertyModalOpen(true);
  };

  const handleSaveProperty = async (payload: SaveBrokerPropertyPayload, editingId?: string) => {
    if (editingId) {
      await handleUpdateProperty(editingId, payload);
    } else {
      await handleCreateProperty(payload);
    }
  };

  const openPropertyDetail = async (prop: BrokerProperty) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const full = await handleFetchPropertyDetail(prop.id);
      setDetailData(full);
    } catch {
      setDetailData({ ...prop, inquiries: [] });
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="aq-shell" dir="rtl">
      <BrokerSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        aiCount={stats?.aiRecommendationsCount ?? 0}
        profile={profile}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="aq-main">
        <header className="aq-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="aq-btn aq-btn-icon aq-mobile-menu-btn"
              aria-label="فتح القائمة"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon size={18} />
            </button>
            <div>
              <h1>لوحة تحكم الوسيط العقاري</h1>
              <p>إدارة المحفظة العقارية، متابعة استفسارات العملاء، ومراجعة توصيات المطابقة الذكية</p>
            </div>
          </div>

          <div className="aq-header-actions">
            <button
              type="button"
              className="aq-btn aq-btn-icon"
              aria-label="تحديث البيانات"
              onClick={() => void refreshAll()}
            >
              <RefreshIcon size={17} />
            </button>
            <button
              type="button"
              className="aq-btn aq-btn-icon"
              aria-label="الإشعارات"
              onClick={() => handleSelectTab('inquiries')}
            >
              <BellIcon size={17} />
              {(stats?.activeInquiries ?? 0) > 0 && <span className="aq-dot" />}
            </button>
            <button type="button" className="aq-btn aq-btn-primary" onClick={openNewProperty}>
              <PlusIcon size={17} />
              إضافة عقار جديد
            </button>
          </div>
        </header>

        {error && (
          <div className="aq-banner error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="aq-btn aq-btn-outline aq-btn-sm"
              onClick={() => void refreshAll()}
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {loading && !profile ? (
          <div className="aq-card aq-empty">جاري تحميل بيانات لوحة الوسيط...</div>
        ) : (
          <>
            {(activeTab === 'overview' || activeTab === 'profile') && (
              <>
                {activeTab === 'overview' && <BrokerStatsGrid stats={stats} />}
                <BrokerProfileCard
                  profile={profile}
                  onEdit={() => setEditProfileOpen(true)}
                  expanded={activeTab === 'profile'}
                />
              </>
            )}

            {(activeTab === 'overview' ||
              activeTab === 'properties' ||
              activeTab === 'ai-matching') && (
              <BrokerPropertiesTable
                properties={properties}
                total={propertiesTotal}
                search={propertySearch}
                onSearchChange={setPropertySearch}
                filter={propertyFilter}
                onFilterChange={setPropertyFilter}
                saving={saving}
                onView={openPropertyDetail}
                onEdit={openEditProperty}
                onChangeStatus={(id, status) => void handleUpdateProperty(id, { status })}
                aiDisclaimer={stats?.aiDisclaimer}
              />
            )}

            {activeTab === 'inquiries' && (
              <BrokerInquiriesPanel
                inquiries={inquiries}
                total={inquiriesTotal}
                search={inquirySearch}
                onSearchChange={setInquirySearch}
                statusFilter={inquiryFilter}
                onStatusFilterChange={setInquiryFilter}
                saving={saving}
                onUpdateStatus={(id, status) => void handleUpdateInquiryStatus(id, status)}
              />
            )}
          </>
        )}
      </main>

      <BrokerProfileEditModal
        open={editProfileOpen}
        profile={profile}
        saving={saving}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <BrokerPropertyModal
        open={propertyModalOpen}
        property={editingProperty}
        saving={saving}
        onClose={() => setPropertyModalOpen(false)}
        onSave={handleSaveProperty}
      />

      <BrokerPropertyDetailModal
        open={detailOpen}
        loading={detailLoading}
        detail={detailData}
        onClose={() => setDetailOpen(false)}
      />
    </div>
  );
}
