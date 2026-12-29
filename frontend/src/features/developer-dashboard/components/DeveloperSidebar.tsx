import React from 'react';
import {
  BuildingIcon,
  CloseIcon,
  GridIcon,
  LayersIcon,
  MessageIcon,
  SparklesIcon,
  UserBadgeIcon,
} from '@shared/components';
import type { DeveloperNavTab, DeveloperProfile } from '../types';

interface DeveloperSidebarProps {
  activeTab: DeveloperNavTab;
  onSelectTab: (tab: DeveloperNavTab) => void;
  inquiriesCount: number;
  profile: DeveloperProfile | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems: Array<{
  id: DeveloperNavTab;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'overview', label: 'لوحة التحكم', icon: GridIcon },
  { id: 'projects', label: 'المشاريع والوحدات', icon: LayersIcon },
  { id: 'inquiries', label: 'استفسارات المشترين', icon: MessageIcon },
  { id: 'ai-insights', label: 'رؤى الطلب الذكية', icon: SparklesIcon },
  { id: 'profile', label: 'ملف المطور', icon: UserBadgeIcon },
];

export function DeveloperSidebar({
  activeTab,
  onSelectTab,
  inquiriesCount,
  profile,
  mobileOpen,
  onCloseMobile,
}: DeveloperSidebarProps): React.ReactElement {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="aq-overlay"
          aria-label="إغلاق القائمة"
          onClick={onCloseMobile}
        />
      )}
      <aside className={`aq-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="aq-brand">
          <div className="aq-brand-mark">
            <BuildingIcon size={22} />
          </div>
          <div className="aq-brand-text">
            <strong>عقاري AI</strong>
            <span>بوابة المطور العقاري</span>
          </div>
          {mobileOpen && (
            <button
              type="button"
              className="aq-btn aq-btn-icon"
              style={{ marginRight: 'auto' }}
              onClick={onCloseMobile}
              aria-label="إغلاق"
            >
              <CloseIcon size={16} />
            </button>
          )}
        </div>

        <nav className="aq-nav" aria-label="تنقل لوحة المطور">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`aq-nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'inquiries' && inquiriesCount > 0 && (
                  <span className="aq-nav-badge">{inquiriesCount}</span>
                )}
                {item.id === 'ai-insights' && (
                  <span
                    className="aq-nav-badge"
                    style={{ background: '#f1f5f9', color: '#475569' }}
                  >
                    تقديري
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="aq-license-box">
          <span>رخصة البيع على الخارطة (وافي)</span>
          <strong>{profile?.wafiLicenseNumber || 'غير مسجل'}</strong>
          <small>{profile?.companyName || 'أضف بيانات الشركة'}</small>
        </div>
      </aside>
    </>
  );
}
