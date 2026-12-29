import React from 'react';
import { CheckCircleIcon, EditIcon } from '@shared/components';
import { getInitials } from '@shared/services/apiClient';
import type { BrokerProfile } from '../types';

interface BrokerProfileCardProps {
  profile: BrokerProfile | null;
  onEdit: () => void;
  expanded?: boolean;
}

const approvalMeta: Record<string, { label: string; cls: string }> = {
  APPROVED: { label: 'معتمد • APPROVED', cls: 'approved' },
  PENDING: { label: 'قيد المراجعة • PENDING', cls: 'pending' },
  REJECTED: { label: 'مرفوض • REJECTED', cls: 'rejected' },
  SUSPENDED: { label: 'موقوف • SUSPENDED', cls: 'inactive' },
};

export function BrokerProfileCard({
  profile,
  onEdit,
  expanded = false,
}: BrokerProfileCardProps): React.ReactElement {
  const status = approvalMeta[profile?.approvalStatus ?? 'PENDING'] ?? approvalMeta.PENDING;

  return (
    <section className="aq-card aq-profile-card" aria-label="ملف الوسيط العقاري">
      <div className="aq-profile-top">
        <div className="aq-profile-identity">
          <div className="aq-avatar">
            {profile?.profileImage ? (
              <img src={profile.profileImage} alt={profile.fullName} />
            ) : (
              getInitials(profile?.fullName || 'وسيط')
            )}
          </div>
          <div>
            <div className="aq-profile-name-row">
              <h2>{profile?.fullName || 'ملف الوسيط العقاري'}</h2>
              <span className={`aq-badge ${status.cls}`}>
                <CheckCircleIcon size={13} />
                {status.label}
              </span>
            </div>
            <p className="aq-profile-subtitle">
              {profile?.companyName
                ? `وسيط عقاري مرخص — ${profile.companyName}`
                : 'وسيط عقاري مسجل في منصة عقاري AI'}
            </p>
          </div>
        </div>

        <div className="aq-profile-actions">
          <span className="aq-badge outline">
            حالة الاعتماد: {profile?.approvalStatus ?? 'PENDING'}
          </span>
          <button type="button" className="aq-btn aq-btn-outline" onClick={onEdit}>
            <EditIcon size={15} />
            تعديل الملف
          </button>
        </div>
      </div>

      <div className="aq-profile-meta-grid">
        <div>
          <span className="aq-meta-label">مناطق الخدمة</span>
          <div className="aq-meta-value">
            {profile?.serviceAreas?.length
              ? profile.serviceAreas.join('، ')
              : 'لم تُحدد مناطق الخدمة بعد'}
          </div>
        </div>
        <div>
          <span className="aq-meta-label">التخصصات العقارية</span>
          <div className="aq-meta-value">
            {profile?.specializations?.length
              ? profile.specializations.join('، ')
              : 'لم تُحدد التخصصات بعد'}
          </div>
        </div>
        <div>
          <span className="aq-meta-label">سنوات الخبرة</span>
          <div className="aq-meta-value">{profile?.yearsOfExperience ?? 0} سنوات</div>
        </div>
      </div>

      {expanded && (
        <div className="aq-profile-meta-grid">
          <div style={{ gridColumn: '1 / -1' }}>
            <span className="aq-meta-label">النبذة المهنية</span>
            <div className="aq-meta-value" style={{ fontWeight: 500, lineHeight: 1.7 }}>
              {profile?.bio || 'لم تُضف نبذة مهنية بعد.'}
            </div>
          </div>
          <div>
            <span className="aq-meta-label">البريد الإلكتروني للتواصل</span>
            <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
              {profile?.contactEmail || profile?.email || '—'}
            </div>
          </div>
          <div>
            <span className="aq-meta-label">رقم الجوال</span>
            <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
              {profile?.contactPhone || profile?.phone || '—'}
            </div>
          </div>
          <div>
            <span className="aq-meta-label">رقم رخصة فال</span>
            <div className="aq-meta-value" dir="ltr" style={{ textAlign: 'right' }}>
              {profile?.licenseNumber || '—'}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
