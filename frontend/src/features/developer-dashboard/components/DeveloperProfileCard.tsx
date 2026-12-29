import React from 'react';
import { CheckCircleIcon, EditIcon } from '@shared/components';
import { getInitials } from '@shared/services/apiClient';
import type { DeveloperProfile } from '../types';

interface DeveloperProfileCardProps {
  profile: DeveloperProfile | null;
  onEdit: () => void;
  expanded?: boolean;
}

const approvalMeta: Record<string, { label: string; cls: string }> = {
  APPROVED: { label: 'معتمد • APPROVED', cls: 'approved' },
  PENDING: { label: 'قيد المراجعة • PENDING', cls: 'pending' },
  REJECTED: { label: 'مرفوض • REJECTED', cls: 'rejected' },
  SUSPENDED: { label: 'موقوف • SUSPENDED', cls: 'inactive' },
};

export function DeveloperProfileCard({
  profile,
  onEdit,
  expanded = false,
}: DeveloperProfileCardProps): React.ReactElement {
  const status = approvalMeta[profile?.approvalStatus ?? 'PENDING'] ?? approvalMeta.PENDING;

  return (
    <section className="aq-card aq-profile-card" aria-label="ملف المطور العقاري">
      <div className="aq-profile-top">
        <div className="aq-profile-identity">
          <div className="aq-avatar" style={{ borderRadius: 14 }}>
            {profile?.companyLogo ? (
              <img src={profile.companyLogo} alt={profile.companyName} />
            ) : (
              getInitials(profile?.companyName || 'مطور')
            )}
          </div>
          <div>
            <div className="aq-profile-name-row">
              <h2>{profile?.companyName || 'ملف شركة التطوير العقاري'}</h2>
              <span className={`aq-badge ${status.cls}`}>
                <CheckCircleIcon size={13} />
                {status.label}
              </span>
            </div>
            <p className="aq-profile-subtitle">
              {profile?.companyDescription || 'أضف وصف الشركة وبيانات التواصل لعرضها للمشترين والمستثمرين.'}
            </p>
          </div>
        </div>

        <div className="aq-profile-actions">
          <button type="button" className="aq-btn aq-btn-outline" onClick={onEdit}>
            <EditIcon size={15} />
            تعديل ملف الشركة
          </button>
        </div>
      </div>

      <div className="aq-profile-meta-grid">
        <div>
          <span className="aq-meta-label">البريد الإلكتروني للتواصل</span>
          <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
            {profile?.contactEmail || '—'}
          </div>
        </div>
        <div>
          <span className="aq-meta-label">رقم التواصل</span>
          <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
            {profile?.contactPhone || '—'}
          </div>
        </div>
        <div>
          <span className="aq-meta-label">رخصة وافي</span>
          <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
            {profile?.wafiLicenseNumber || '—'}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="aq-profile-meta-grid">
          <div>
            <span className="aq-meta-label">الموقع الإلكتروني</span>
            <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
              {profile?.website || '—'}
            </div>
          </div>
          <div>
            <span className="aq-meta-label">العنوان</span>
            <div className="aq-meta-value">{profile?.address || '—'}</div>
          </div>
          <div>
            <span className="aq-meta-label">إجمالي المشاريع المسجلة</span>
            <div className="aq-meta-value">{profile?.totalProjects ?? 0} مشروع</div>
          </div>
        </div>
      )}
    </section>
  );
}
