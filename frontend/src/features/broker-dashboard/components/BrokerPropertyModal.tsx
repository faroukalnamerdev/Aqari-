import React, { useEffect, useState } from 'react';
import { CloseIcon } from '@shared/components';
import type { PropertyPurpose, PropertyType } from '@shared/types';
import type { BrokerProperty, SaveBrokerPropertyPayload } from '../types';

interface BrokerPropertyModalProps {
  open: boolean;
  property: BrokerProperty | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: SaveBrokerPropertyPayload, editingId?: string) => Promise<unknown>;
}

const propertyTypes: Array<{ value: PropertyType; label: string }> = [
  { value: 'VILLA', label: 'فيلا' },
  { value: 'APARTMENT', label: 'شقة' },
  { value: 'FLOOR', label: 'دور' },
  { value: 'TOWNHOUSE', label: 'تاون هاوس' },
  { value: 'DUPLEX', label: 'دوبلكس' },
  { value: 'OFFICE', label: 'مكتب تجاري' },
  { value: 'COMMERCIAL', label: 'مجمع تجاري' },
  { value: 'LAND', label: 'أرض' },
];

export function BrokerPropertyModal({
  open,
  property,
  saving,
  onClose,
  onSave,
}: BrokerPropertyModalProps): React.ReactElement | null {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<PropertyType>('VILLA');
  const [purpose, setPurpose] = useState<PropertyPurpose>('SALE');
  const [price, setPrice] = useState('');
  const [areaSqm, setAreaSqm] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [city, setCity] = useState('الرياض');
  const [district, setDistrict] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (property) {
        setTitle(property.title);
        setType(property.type);
        setPurpose(property.purpose);
        setPrice(String(property.price));
        setAreaSqm(property.areaSqm != null ? String(property.areaSqm) : '');
        setBedrooms(property.bedrooms != null ? String(property.bedrooms) : '');
        setBathrooms(property.bathrooms != null ? String(property.bathrooms) : '');
        setCity(property.city);
        setDistrict(property.district || '');
        setImageUrl(property.imageUrl || '');
        setDescription(property.description || '');
      } else {
        setTitle('');
        setType('VILLA');
        setPurpose('SALE');
        setPrice('');
        setAreaSqm('');
        setBedrooms('');
        setBathrooms('');
        setCity('الرياض');
        setDistrict('');
        setImageUrl('');
        setDescription('');
      }
      setLocalError(null);
    }
  }, [open, property]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!title.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setLocalError('يرجى إدخال عنوان صحيح وسعر أكبر من صفر.');
      return;
    }

    try {
      await onSave(
        {
          title: title.trim(),
          type,
          purpose,
          price: numericPrice,
          areaSqm: areaSqm ? Number(areaSqm) : undefined,
          bedrooms: bedrooms ? Number(bedrooms) : undefined,
          bathrooms: bathrooms ? Number(bathrooms) : undefined,
          city: city.trim(),
          district: district.trim() || undefined,
          imageUrl: imageUrl.trim() || undefined,
          description: description.trim() || undefined,
        },
        property?.id,
      );
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر حفظ العقار');
    }
  };

  return (
    <div className="aq-modal-backdrop" role="dialog" aria-modal="true" aria-label="بيانات العقار">
      <form className="aq-modal" onSubmit={handleSubmit}>
        <div className="aq-modal-header">
          <h3>{property ? 'تعديل بيانات العقار' : 'إضافة عقار جديد'}</h3>
          <button type="button" className="aq-btn aq-btn-icon" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="aq-modal-body">
          {localError && <div className="aq-banner error">{localError}</div>}

          <div className="aq-form-grid">
            <div className="aq-field full">
              <label htmlFor="prop-title">عنوان العقار</label>
              <input
                id="prop-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="مثال: فيلا مودرن زاوية — حي الملقا، الرياض"
              />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-type">نوع العقار</label>
              <select id="prop-type" value={type} onChange={(e) => setType(e.target.value as PropertyType)}>
                {propertyTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="aq-field">
              <label htmlFor="prop-purpose">الغرض</label>
              <select
                id="prop-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as PropertyPurpose)}
              >
                <option value="SALE">بيع</option>
                <option value="RENT">إيجار</option>
              </select>
            </div>

            <div className="aq-field">
              <label htmlFor="prop-price">السعر (ر.س)</label>
              <input
                id="prop-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-area">المساحة (م²)</label>
              <input
                id="prop-area"
                type="number"
                min={1}
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-city">المدينة</label>
              <input id="prop-city" value={city} onChange={(e) => setCity(e.target.value)} required />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-district">الحي</label>
              <input id="prop-district" value={district} onChange={(e) => setDistrict(e.target.value)} />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-beds">عدد الغرف</label>
              <input
                id="prop-beds"
                type="number"
                min={0}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
              />
            </div>

            <div className="aq-field">
              <label htmlFor="prop-baths">دورات المياه</label>
              <input
                id="prop-baths"
                type="number"
                min={0}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="prop-image">رابط صورة العقار</label>
              <input
                id="prop-image"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="aq-field full">
              <label htmlFor="prop-desc">وصف العقار</label>
              <textarea
                id="prop-desc"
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
            {saving ? 'جاري الحفظ...' : property ? 'تحديث العقار' : 'إضافة العقار'}
          </button>
        </div>
      </form>
    </div>
  );
}
