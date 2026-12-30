import React, { useState } from 'react';
import {
  CURRENCY_OPTIONS,
  FACILITY_OPTIONS,
  FINISHING_CONDITION_OPTIONS,
  LISTING_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type ValuationFormErrors,
  type ValuationFormValues,
} from '../types';

export interface ValuationFormProps {
  submitting: boolean;
  onSubmit: (values: ValuationFormValues) => Promise<ValuationFormErrors | null>;
  onResetResult: () => void;
}

const INITIAL_VALUES: ValuationFormValues = {
  propertyType: 'APARTMENT',
  listingType: 'SALE',
  city: '',
  location: '',
  areaSqm: '',
  rooms: '3',
  bathrooms: '2',
  propertyAgeYears: '0',
  finishingCondition: 'SUPER_LUX',
  facilities: [],
  currency: 'SAR',
};

export function ValuationForm({
  submitting,
  onSubmit,
  onResetResult,
}: ValuationFormProps): React.ReactElement {
  const [values, setValues] = useState<ValuationFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ValuationFormErrors>({});

  const updateField = <K extends keyof ValuationFormValues>(
    field: K,
    value: ValuationFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const toggleFacility = (facility: string) => {
    setValues((prev) => {
      const exists = prev.facilities.includes(facility);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((item) => item !== facility)
          : [...prev.facilities, facility],
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = await onSubmit(values);
    setErrors(validationErrors ?? {});
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    onResetResult();
  };

  return (
    <form className="val-card" onSubmit={handleSubmit} noValidate>
      <h2 className="val-card-title">بيانات العقار المطلوب تقييمه</h2>

      <div className="val-form-row">
        <div className="val-field">
          <label className="val-label" htmlFor="val-property-type">
            نوع العقار
          </label>
          <select
            id="val-property-type"
            className="val-select"
            value={values.propertyType}
            onChange={(e) =>
              updateField(
                'propertyType',
                e.target.value as ValuationFormValues['propertyType'],
              )
            }
          >
            {PROPERTY_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="val-field">
          <span className="val-label">الغرض (بيع أو إيجار)</span>
          <div className="val-segmented" role="group" aria-label="نوع العرض">
            {LISTING_TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`val-segmented-btn ${
                  values.listingType === option.value
                    ? 'val-segmented-btn--active'
                    : ''
                }`}
                aria-pressed={values.listingType === option.value}
                onClick={() => updateField('listingType', option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="val-form-row">
        <div className="val-field">
          <label className="val-label" htmlFor="val-city">
            المدينة *
          </label>
          <input
            id="val-city"
            type="text"
            className={`val-input ${errors.city ? 'val-input--error' : ''}`}
            placeholder="مثال: الرياض"
            value={values.city}
            onChange={(e) => updateField('city', e.target.value)}
            required
          />
          {errors.city && <span className="val-error-text">{errors.city}</span>}
        </div>

        <div className="val-field">
          <label className="val-label" htmlFor="val-location">
            الحي / الموقع *
          </label>
          <input
            id="val-location"
            type="text"
            className={`val-input ${errors.location ? 'val-input--error' : ''}`}
            placeholder="مثال: حي الياسمين"
            value={values.location}
            onChange={(e) => updateField('location', e.target.value)}
            required
          />
          {errors.location && (
            <span className="val-error-text">{errors.location}</span>
          )}
        </div>
      </div>

      <div className="val-form-row val-form-row--3">
        <div className="val-field">
          <label className="val-label" htmlFor="val-area">
            المساحة (م²) *
          </label>
          <input
            id="val-area"
            type="number"
            min="1"
            step="0.5"
            className={`val-input ${errors.areaSqm ? 'val-input--error' : ''}`}
            placeholder="180"
            value={values.areaSqm}
            onChange={(e) => updateField('areaSqm', e.target.value)}
            required
          />
          {errors.areaSqm && (
            <span className="val-error-text">{errors.areaSqm}</span>
          )}
        </div>

        <div className="val-field">
          <label className="val-label" htmlFor="val-rooms">
            عدد الغرف
          </label>
          <input
            id="val-rooms"
            type="number"
            min="0"
            max="100"
            step="1"
            className={`val-input ${errors.rooms ? 'val-input--error' : ''}`}
            value={values.rooms}
            onChange={(e) => updateField('rooms', e.target.value)}
          />
          {errors.rooms && <span className="val-error-text">{errors.rooms}</span>}
        </div>

        <div className="val-field">
          <label className="val-label" htmlFor="val-bathrooms">
            عدد الحمامات
          </label>
          <input
            id="val-bathrooms"
            type="number"
            min="0"
            max="100"
            step="1"
            className={`val-input ${errors.bathrooms ? 'val-input--error' : ''}`}
            value={values.bathrooms}
            onChange={(e) => updateField('bathrooms', e.target.value)}
          />
          {errors.bathrooms && (
            <span className="val-error-text">{errors.bathrooms}</span>
          )}
        </div>
      </div>

      <div className="val-form-row val-form-row--3">
        <div className="val-field">
          <label className="val-label" htmlFor="val-age">
            عمر العقار (سنوات)
          </label>
          <input
            id="val-age"
            type="number"
            min="0"
            max="200"
            step="1"
            className={`val-input ${
              errors.propertyAgeYears ? 'val-input--error' : ''
            }`}
            value={values.propertyAgeYears}
            onChange={(e) => updateField('propertyAgeYears', e.target.value)}
          />
          {errors.propertyAgeYears && (
            <span className="val-error-text">{errors.propertyAgeYears}</span>
          )}
        </div>

        <div className="val-field">
          <label className="val-label" htmlFor="val-finishing">
            حالة التشطيب
          </label>
          <select
            id="val-finishing"
            className="val-select"
            value={values.finishingCondition}
            onChange={(e) =>
              updateField(
                'finishingCondition',
                e.target.value as ValuationFormValues['finishingCondition'],
              )
            }
          >
            {FINISHING_CONDITION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="val-field">
          <label className="val-label" htmlFor="val-currency">
            العملة
          </label>
          <select
            id="val-currency"
            className="val-select"
            value={values.currency}
            onChange={(e) =>
              updateField(
                'currency',
                e.target.value as ValuationFormValues['currency'],
              )
            }
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="val-field">
        <span className="val-label">المرافق والمميزات</span>
        <div className="val-chips" role="group" aria-label="المرافق">
          {FACILITY_OPTIONS.map((option) => {
            const selected = values.facilities.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                className={`val-chip ${selected ? 'val-chip--selected' : ''}`}
                aria-pressed={selected}
                onClick={() => toggleFacility(option.value)}
              >
                {selected ? '✓ ' : '+ '}
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="val-submit-row">
        <button
          type="submit"
          className="val-btn val-btn--primary"
          disabled={submitting}
        >
          {submitting ? 'جاري إرسال طلب التقييم...' : 'احصل على التقييم التقديري'}
        </button>
        <button
          type="button"
          className="val-btn val-btn--ghost"
          onClick={handleReset}
          disabled={submitting}
        >
          إعادة تعيين
        </button>
      </div>
    </form>
  );
}
