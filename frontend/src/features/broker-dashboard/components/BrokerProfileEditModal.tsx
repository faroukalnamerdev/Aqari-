import React, { useEffect, useState } from 'react';
import { CloseIcon } from '@shared/components';
import type { BrokerProfile, UpdateBrokerProfilePayload } from '../types';

interface BrokerProfileEditModalProps {
  open: boolean;
  profile: BrokerProfile | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: UpdateBrokerProfilePayload) => Promise<unknown>;
}

export function BrokerProfileEditModal({
  open,
  profile,
  saving,
  onClose,
  onSave,
}: BrokerProfileEditModalProps): React.ReactElement | null {
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('0');
  const [serviceAreasText, setServiceAreasText] = useState('');
  const [specializationsText, setSpecializationsText] = useState('');
  const [bio, setBio] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open && profile) {
      setFullName(profile.fullName || '');
      setCompanyName(profile.companyName || '');
      setProfileImage(profile.profileImage || '');
      setContactEmail(profile.contactEmail || profile.email || '');
      setContactPhone(profile.contactPhone || profile.phone || '');
      setLicenseNumber(profile.licenseNumber || '');
      setYearsOfExperience(String(profile.yearsOfExperience ?? 0));
      setServiceAreasText((profile.serviceAreas ?? []).join('، '));
      setSpecializationsText((profile.specializations ?? []).join('، '));
      setBio(profile.bio || '');
      setLocalError(null);
    }
  }, [open, profile]);

  if (!open) return null;

  const splitList = (raw: string): string[] =>
    raw
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const years = Number(yearsOfExperience);
    if (!Number.isInteger(years) || years < 0 || years > 70) {
      setLocalError('سنوات الخبرة يجب أن تكون رقماً صحيحاً بين 0 و 70.');
      return;
    }
    setLocalError(null);

    try {
      await onSave({
        fullName: fullName.trim() || undefined,
        companyName: companyName.trim() || undefined,
        profileImage: profileImage.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        licenseNumber: licenseNumber.trim() || undefined,
        yearsOfExperience: years,
        serviceAreas: splitList(serviceAreasText),
        specializations: splitList(specializationsText),
        bio: bio.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر حفظ التعديلات');
    }
  };

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="تعديل ملف الوسيط">
      <form className="aq-modal" onSubmit={handleSubmit}>
        <div className="aq-modal-header">
          <h3>تعديل ملف الوسيط العقاري</h3>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          {localError && <div className="aq-banner error">{localError}</div>}

          <div className="aq-form-grid">
            <div className="aq-field">
              <label htmlFor="broker-fullName">الاسم الكامل</label>
              <input
                id="broker-fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="aq-field">
              <label htmlFor="broker-company">الشركة / المكتب العقاري</label>
              <input
                id="broker-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="broker-email">البريد الإلكتروني للتواصل</label>
              <input
                id="broker-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="broker-phone">رقم الجوال</label>
              <input
                id="broker-phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="broker-license">رقم ترخيص فال</label>
              <input
                id="broker-license"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="FAL-1200018492"
              />
            </div>

            <div className="aq-field">
              <label htmlFor="broker-years">سنوات الخبرة</label>
              <input
                id="broker-years"
                type="number"
                min={0}
                max={70}
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="broker-image">رابط الصورة الشخصية</label>
              <input
                id="broker-image"
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="broker-areas">مناطق الخدمة (افصل بفاصلة)</label>
              <input
                id="broker-areas"
                value={serviceAreasText}
                onChange={(e) => setServiceAreasText(e.target.value)}
                placeholder="شمال الرياض، حي الملقا، حي الياسمين"
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="broker-specs">التخصصات العقارية (افصل بفاصلة)</label>
              <input
                id="broker-specs"
                value={specializationsText}
                onChange={(e) => setSpecializationsText(e.target.value)}
                placeholder="فلل سكنية فاخرة، مجمعات تجارية، أراضي استثمارية"
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="broker-bio">النبذة المهنية</label>
              <textarea
                id="broker-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="اكتب نبذة مختصرة عن خبرتك العقارية..."
              />
            </div>
          </div>
        </div>

        <div className="aq-modal-footer">
          <button type="button" className="aq-btn aq-btn-outline" onClick={onClose}>
            إلغاء
          </button>
          <button type="submit" className="aq-btn aq-btn-primary" disabled={saving}>
            {saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
          </button>
        </div>
      </form>
    </div>
  );
}
