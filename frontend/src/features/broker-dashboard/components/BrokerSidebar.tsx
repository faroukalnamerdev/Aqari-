import React from 'react';
import {
  BuildingIcon,
  CloseIcon,
  GridIcon,
  MessageIcon,
  SparklesIcon,
  UserBadgeIcon,
} from '@shared/components';
import type { BrokerNavTab, BrokerProfile } from '../types';

interface BrokerSidebarProps {
  activeTab: BrokerNavTab;
  onSelectTab: (tab: BrokerNavTab) => void;
  aiCount: number;
  profile: BrokerProfile | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems: Array<{
  id: BrokerNavTab;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'overview', label: 'لوحة التحكم', icon: GridIcon },
  { id: 'properties', label: 'العقارات المُدارة', icon: BuildingIcon },
  { id: 'inquiries', label: 'الاستفسارات والعملاء', icon: MessageIcon },
  { id: 'ai-matching', label: 'المطابقة الذكية', icon: SparklesIcon },
  { id: 'profile', label: 'ملف الوسيط', icon: UserBadgeIcon },
];

export function BrokerSidebar({
  activeTab,
  onSelectTab,
  aiCount,
  profile,
  mobileOpen,
  onCloseMobile,
}: BrokerSidebarProps): React.ReactElement {
  const formattedExpiry = profile?.licenseExpiresAt
    ? new Date(profile.licenseExpiresAt).toLocaleDateString('ar-SA')
    : null;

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
            <span>بوابة الوسيط العقاري</span>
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

        <nav className="aq-nav" aria-label="تنقل لوحة الوسيط">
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
                {item.id === 'ai-matching' && aiCount > 0 && (
                  <span className="aq-nav-badge">{aiCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="aq-license-box">
          <span>ترخيص الهيئة العامة للعقار</span>
          <strong>{profile?.licenseNumber || 'غير مسجل'}</strong>
          <small>
            {formattedExpiry ? `ساري حتى ${formattedExpiry}` : 'أضف رقم وتاريخ الترخيص'}
          </small>
        </div>
      </aside>
    </>
  );
}
