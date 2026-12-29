import React, { useState } from 'react';
import { BellIcon, MenuIcon, PlusIcon, RefreshIcon } from '@shared/components';
import '@shared/styles/dashboardTokens.css';
import {
  AiDemandInsightsCard,
  DeveloperInquiriesSummary,
  DeveloperProfileCard,
  DeveloperProfileEditModal,
  DeveloperSidebar,
  DeveloperStatsGrid,
  ProjectDetailModal,
  ProjectFormModal,
  ProjectPortfolioSection,
} from '../components';
import { useDeveloperDashboard } from '../hooks';
import type {
  DeveloperNavTab,
  DevelopmentProject,
  SaveProjectPayload,
} from '../types';

export function DeveloperDashboardPage(): React.ReactElement {
  const {
    profile,
    stats,
    projects,
    projectsTotal,
    inquiries,
    inquiriesTotal,
    projectSearch,
    setProjectSearch,
    projectFilter,
    setProjectFilter,
    inquirySearch,
    setInquirySearch,
    inquiryFilter,
    setInquiryFilter,
    loading,
    saving,
    error,
    refreshAll,
    handleSaveProfile,
    handleCreateProject,
    handleUpdateProject,
    handleChangeProjectStatus,
    handleDeleteProject,
    handleLoadProjectDetails,
    handleAddProjectProperty,
    handleRemoveProjectProperty,
    handleUpdateInquiryStatus,
  } = useDeveloperDashboard();

  const [activeTab, setActiveTab] = useState<DeveloperNavTab>('overview');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<DevelopmentProject | null>(null);
  const [viewingProject, setViewingProject] = useState<DevelopmentProject | null>(null);

  const openNewProject = () => {
    setEditingProject(null);
    setProjectFormOpen(true);
  };

  const openEditProject = (proj: DevelopmentProject) => {
    setEditingProject(proj);
    setProjectFormOpen(true);
  };

  const handleSaveProject = async (payload: SaveProjectPayload, editingId?: string) => {
    if (editingId) {
      await handleUpdateProject(editingId, payload);
    } else {
      await handleCreateProject(payload);
    }
  };

  return (
    <div className="aq-shell" dir="rtl">
      <DeveloperSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        inquiriesCount={stats?.totalInquiries ?? 0}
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
              <h1>لوحة تحكم المطور العقاري</h1>
              <p>إدارة المشاريع ومخزون الوحدات، متابعة الاستفسارات الواردة، واستعراض تقديرات الطلب السوقي</p>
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
              aria-label="استفسارات المشترين"
              onClick={() => setActiveTab('inquiries')}
            >
              <BellIcon size={17} />
              {(stats?.todayInquiries ?? 0) > 0 && <span className="aq-dot" />}
            </button>
            <button type="button" className="aq-btn aq-btn-primary" onClick={openNewProject}>
              <PlusIcon size={17} />
              إضافة مشروع / وحدة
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
          <div className="aq-card aq-empty">جاري تحميل بيانات لوحة المطور...</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <DeveloperStatsGrid stats={stats} />
                <ProjectPortfolioSection
                  projects={projects}
                  total={projectsTotal}
                  search={projectSearch}
                  onSearchChange={setProjectSearch}
                  filter={projectFilter}
                  onFilterChange={setProjectFilter}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  saving={saving}
                  onView={setViewingProject}
                  onEdit={openEditProject}
                  onChangeStatus={(id, st) => void handleChangeProjectStatus(id, st)}
                  onDelete={(id) => void handleDeleteProject(id)}
                />
                <div className="aq-two-col">
                  <DeveloperInquiriesSummary
                    inquiries={inquiries.slice(0, 4)}
                    totalInquiries={stats?.totalInquiries ?? inquiriesTotal}
                    avgResponseMinutes={stats?.avgResponseMinutes ?? null}
                    onViewAll={() => setActiveTab('inquiries')}
                  />
                  <AiDemandInsightsCard
                    insights={stats?.demandInsights ?? []}
                    disclaimer={stats?.demandDisclaimer}
                  />
                </div>
              </>
            )}

            {activeTab === 'projects' && (
              <ProjectPortfolioSection
                projects={projects}
                total={projectsTotal}
                search={projectSearch}
                onSearchChange={setProjectSearch}
                filter={projectFilter}
                onFilterChange={setProjectFilter}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                saving={saving}
                onView={setViewingProject}
                onEdit={openEditProject}
                onChangeStatus={(id, st) => void handleChangeProjectStatus(id, st)}
                onDelete={(id) => void handleDeleteProject(id)}
              />
            )}

            {activeTab === 'inquiries' && (
              <>
                <div className="aq-toolbar">
                  <div className="aq-tabs">
                    {[
                      { id: 'ALL', label: 'الكل' },
                      { id: 'NEW', label: 'جديد' },
                      { id: 'OPEN', label: 'قيد المتابعة' },
                      { id: 'SCHEDULED', label: 'تمت الجدولة' },
                      { id: 'CLOSED', label: 'مغلق' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        className={`aq-tab ${inquiryFilter === tab.id ? 'active' : ''}`}
                        onClick={() => setInquiryFilter(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <label className="aq-search">
                    <input
                      type="search"
                      value={inquirySearch}
                      onChange={(e) => setInquirySearch(e.target.value)}
                      placeholder="ابحث باسم المشتري أو المشروع..."
                    />
                  </label>
                </div>
                <DeveloperInquiriesSummary
                  inquiries={inquiries}
                  totalInquiries={inquiriesTotal}
                  avgResponseMinutes={stats?.avgResponseMinutes ?? null}
                  showStatusEditor
                  saving={saving}
                  onUpdateStatus={(id, st) => void handleUpdateInquiryStatus(id, st)}
                />
              </>
            )}

            {activeTab === 'ai-insights' && (
              <AiDemandInsightsCard
                insights={stats?.demandInsights ?? []}
                disclaimer={stats?.demandDisclaimer}
              />
            )}

            {activeTab === 'profile' && (
              <DeveloperProfileCard
                profile={profile}
                onEdit={() => setEditProfileOpen(true)}
                expanded
              />
            )}
          </>
        )}
      </main>

      <DeveloperProfileEditModal
        open={editProfileOpen}
        profile={profile}
        saving={saving}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ProjectFormModal
        open={projectFormOpen}
        project={editingProject}
        saving={saving}
        onClose={() => setProjectFormOpen(false)}
        onSave={handleSaveProject}
      />

      <ProjectDetailModal
        open={Boolean(viewingProject)}
        project={viewingProject}
        saving={saving}
        onClose={() => setViewingProject(null)}
        onLoadDetails={handleLoadProjectDetails}
        onAddProperty={handleAddProjectProperty}
        onRemoveProperty={handleRemoveProjectProperty}
      />
    </div>
  );
}
