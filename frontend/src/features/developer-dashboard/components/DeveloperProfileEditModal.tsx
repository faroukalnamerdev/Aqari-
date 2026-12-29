import React, { useEffect, useState } from 'react';
import { CloseIcon } from '@shared/components';
import type { DeveloperProfile, UpdateDeveloperProfilePayload } from '../types';

interface DeveloperProfileEditModalProps {
  open: boolean;
  profile: DeveloperProfile | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: UpdateDeveloperProfilePayload) => Promise<unknown>;
}

export function DeveloperProfileEditModal({
  open,
  profile,
  saving,
  onClose,
  onSave,
}: DeveloperProfileEditModalProps): React.ReactElement | null {
  const [companyName, setCompanyName] = useState('');
  const [companyLogo, setCompanyLogo] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [wafiLicenseNumber, setWafiLicenseNumber] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open && profile) {
      setCompanyName(profile.companyName || '');
      setCompanyLogo(profile.companyLogo || '');
      setCompanyDescription(profile.companyDescription || '');
      setContactEmail(profile.contactEmail || '');
      setContactPhone(profile.contactPhone || '');
      setWebsite(profile.website || '');
      setAddress(profile.address || '');
      setWafiLicenseNumber(profile.wafiLicenseNumber || '');
      setLocalError(null);
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setLocalError('اسم الشركة مطلوب.');
      return;
    }

    try {
      await onSave({
        companyName: companyName.trim(),
        companyLogo: companyLogo.trim() || undefined,
        companyDescription: companyDescription.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        website: website.trim() || undefined,
        address: address.trim() || undefined,
        wafiLicenseNumber: wafiLicenseNumber.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر حفظ تعديلات الشركة');
    }
  };

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="تعديل ملف المطور">
      <form className="aq-modal" onSubmit={handleSubmit}>
        <div className="aq-modal-header">
          <h3>تعديل ملف شركة التطوير العقاري</h3>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          {localError && <div className="aq-banner error">{localError}</div>}

          <div className="aq-form-grid">
            <div className="aq-field full">
              <label htmlFor="dev-companyName">اسم الشركة</label>
              <input
                id="dev-companyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>

            <div className="aq-field">
              <label htmlFor="dev-email">البريد الإلكتروني للتواصل</label>
              <input
                id="dev-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="dev-phone">رقم الهاتف</label>
              <input
                id="dev-phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="dev-wafi">رقم رخصة وافي</label>
              <input
                id="dev-wafi"
                value={wafiLicenseNumber}
                onChange={(e) => setWafiLicenseNumber(e.target.value)}
                placeholder="WAFI-4402198"
              />
            </div>

            <div className="aq-field">
              <label htmlFor="dev-website">الموقع الإلكتروني</label>
              <input
                id="dev-website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="dev-logo">رابط شعار الشركة</label>
              <input
                id="dev-logo"
                value={companyLogo}
                onChange={(e) => setCompanyLogo(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="dev-address">عنوان المقر</label>
              <input
                id="dev-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="dev-desc">وصف الشركة</label>
              <textarea
                id="dev-desc"
                value={companyDescription}
                onChange={(e) => setCompanyDescription(e.target.value)}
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
