import React, { useEffect, useState } from 'react';
import { CloseIcon } from '@shared/components';
import type { ProjectStatus } from '@shared/types';
import type { DevelopmentProject, SaveProjectPayload } from '../types';

interface ProjectFormModalProps {
  open: boolean;
  project: DevelopmentProject | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: SaveProjectPayload, editingId?: string) => Promise<unknown>;
}

export function ProjectFormModal({
  open,
  project,
  saving,
  onClose,
  onSave,
}: ProjectFormModalProps): React.ReactElement | null {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('الرياض');
  const [district, setDistrict] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('DRAFT');
  const [totalUnits, setTotalUnits] = useState('0');
  const [availableUnits, setAvailableUnits] = useState('0');
  const [startingPrice, setStartingPrice] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (project) {
        setName(project.name);
        setLocation(project.location);
        setCity(project.city);
        setDistrict(project.district || '');
        setImageUrl(project.imageUrl || '');
        setDescription(project.description || '');
        setStatus(project.status);
        setTotalUnits(String(project.totalUnits));
        setAvailableUnits(String(project.availableUnits));
        setStartingPrice(project.startingPrice != null ? String(project.startingPrice) : '');
      } else {
        setName('');
        setLocation('');
        setCity('الرياض');
        setDistrict('');
        setImageUrl('');
        setDescription('');
        setStatus('DRAFT');
        setTotalUnits('20');
        setAvailableUnits('20');
        setStartingPrice('');
      }
      setLocalError(null);
    }
  }, [open, project]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalNum = Number(totalUnits);
    const availNum = Number(availableUnits);
    if (!name.trim() || !location.trim() || !city.trim()) {
      setLocalError('اسم المشروع والموقع والمدينة حقول مطلوبة.');
      return;
    }
    if (availNum > totalNum) {
      setLocalError('عدد الوحدات المتاحة لا يمكن أن يتجاوز إجمالي الوحدات.');
      return;
    }

    try {
      await onSave(
        {
          name: name.trim(),
          location: location.trim(),
          city: city.trim(),
          district: district.trim() || undefined,
          imageUrl: imageUrl.trim() || undefined,
          description: description.trim() || undefined,
          status,
          totalUnits: totalNum,
          availableUnits: availNum,
          startingPrice: startingPrice ? Number(startingPrice) : undefined,
        },
        project?.id,
      );
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر حفظ المشروع');
    }
  };

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="نموذج المشروع">
      <form className="aq-modal" onSubmit={handleSubmit}>
        <div className="aq-modal-header">
          <h3>{project ? 'تعديل مشروع التطوير' : 'إضافة مشروع تطوير جديد'}</h3>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          {localError && <div className="aq-banner error">{localError}</div>}

          <div className="aq-form-grid">
            <div className="aq-field full">
              <label htmlFor="proj-name">اسم المشروع</label>
              <input
                id="proj-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="مثال: ضاحية النرجس السكنية"
              />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-city">المدينة</label>
              <input id="proj-city" value={city} onChange={(e) => setCity(e.target.value)} required />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-district">الحي</label>
              <input id="proj-district" value={district} onChange={(e) => setDistrict(e.target.value)} />
            </div>

            <div className="aq-field full">
              <label htmlFor="proj-location">الموقع التفصيلي</label>
              <input
                id="proj-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="شمال الرياض، طريق الملك سلمان"
              />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-total">إجمالي الوحدات</label>
              <input
                id="proj-total"
                type="number"
                min={0}
                value={totalUnits}
                onChange={(e) => setTotalUnits(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-available">الوحدات المتاحة</label>
              <input
                id="proj-available"
                type="number"
                min={0}
                value={availableUnits}
                onChange={(e) => setAvailableUnits(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-price">السعر الابتدائي (ر.س)</label>
              <input
                id="proj-price"
                type="number"
                min={0}
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="proj-status">الحالة</label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="DRAFT">مسودة (DRAFT)</option>
                <option value="PLANNING">تخطيط (PLANNING)</option>
                <option value="PENDING">إرسال للمراجعة (PENDING)</option>
                {project && (
                  <>
                    <option value="UNDER_CONSTRUCTION">قيد الإنشاء</option>
                    <option value="READY">جاهز</option>
                    <option value="SOLD_OUT">مباع بالكامل</option>
                    <option value="INACTIVE">غير نشط</option>
                  </>
                )}
              </select>
            </div>

            <div className="aq-field full">
              <label htmlFor="proj-image">رابط صورة المشروع</label>
              <input
                id="proj-image"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="proj-desc">وصف المشروع</label>
              <textarea
                id="proj-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="aq-modal-footer">
          <button type="button" className="aq-btn aq-btn-outline" onClick={onClose}>
            إلغاء
          </button>
          <button type="submit" className="aq-btn aq-btn-primary" disabled={saving}>
            {saving ? 'جاري الحفظ...' : project ? 'تحديث المشروع' : 'إنشاء المشروع'}
          </button>
        </div>
      </form>
    </div>
  );
}
