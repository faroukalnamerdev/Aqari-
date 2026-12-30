import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Input, Select, Spinner } from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import type { FinishingCondition, ListingPurpose, PropertyType } from '@shared/types';
import { formatCurrency } from '@shared/utils';
import { ImageUploader, type LocalImageItem } from '../components';
import { propertyService, resolveMediaUrl } from '../services';
import {
  CURRENCY_OPTIONS,
  FACILITY_OPTIONS,
  FINISHING_CONDITION_OPTIONS,
  LISTING_PURPOSE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type PropertyImageItem,
  type PropertyPayload,
} from '../types';

type StepNumber = 1 | 2 | 3 | 4;

const STEPS: { number: StepNumber; label: string }[] = [
  { number: 1, label: 'Basic Information' },
  { number: 2, label: 'Location & Specs' },
  { number: 3, label: 'Media Upload' },
  { number: 4, label: 'Review & Submit' },
];

interface FormState {
  title: string;
  description: string;
  propertyType: PropertyType;
  purpose: ListingPurpose;
  price: string;
  currency: string;
  city: string;
  district: string;
  address: string;
  areaSqm: string;
  rooms: string;
  bathrooms: string;
  propertyAge: string;
  finishingCondition: FinishingCondition | '';
  facilities: string[];
}

const INITIAL_FORM: FormState = {
  title: '',
  description: '',
  propertyType: 'APARTMENT',
  purpose: 'SALE',
  price: '',
  currency: 'SAR',
  city: '',
  district: '',
  address: '',
  areaSqm: '',
  rooms: '',
  bathrooms: '',
  propertyAge: '',
  finishingCondition: '',
  facilities: [],
};

export function AddPropertyPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [step, setStep] = useState<StepNumber>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [existingImages, setExistingImages] = useState<PropertyImageItem[]>([]);
  const [localImages, setLocalImages] = useState<LocalImageItem[]>([]);
  const [primaryLocalId, setPrimaryLocalId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isEditMode);
  const [saving, setSaving] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>();
  const [success, setSuccess] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<string | null>(null);
  const [moderationNote, setModerationNote] = useState<string | null>(null);
  const localImagesRef = useRef<LocalImageItem[]>([]);

  useEffect(() => {
    localImagesRef.current = localImages;
  }, [localImages]);

  useEffect(() => {
    return () => {
      for (const item of localImagesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    propertyService
      .getForManagement(id)
      .then((property) => {
        if (!active) return;
        setForm({
          title: property.title || '',
          description: property.description || '',
          propertyType: property.propertyType,
          purpose: property.purpose,
          price: property.price !== null && property.price !== undefined ? String(property.price) : '',
          currency: property.currency || 'SAR',
          city: property.city || '',
          district: property.district || '',
          address: property.address || '',
          areaSqm:
            property.areaSqm !== null && property.areaSqm !== undefined
              ? String(property.areaSqm)
              : '',
          rooms: property.rooms !== null && property.rooms !== undefined ? String(property.rooms) : '',
          bathrooms:
            property.bathrooms !== null && property.bathrooms !== undefined
              ? String(property.bathrooms)
              : '',
          propertyAge:
            property.propertyAge !== null && property.propertyAge !== undefined
              ? String(property.propertyAge)
              : '',
          finishingCondition: property.finishingCondition || '',
          facilities: property.facilities || [],
        });
        setExistingImages(property.images || []);
        setCurrentStatus(property.status);
        setModerationNote(property.moderationNote);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load property for editing.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleFacility = (facility: string) => {
    setForm((prev) => {
      const exists = prev.facilities.includes(facility);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((f) => f !== facility)
          : [...prev.facilities, facility],
      };
    });
  };

  const validateStep = (targetStep: StepNumber, forSubmit = false): boolean => {
    const errors: Record<string, string> = {};

    if (targetStep === 1 || forSubmit) {
      if (form.title.trim().length < 3) {
        errors.title = 'Property title must be at least 3 characters.';
      }
      if (forSubmit && form.description.trim().length < 10) {
        errors.description = 'Description must be at least 10 characters before submitting for review.';
      }
      if (form.price.trim() !== '') {
        const priceVal = Number(form.price);
        if (!Number.isFinite(priceVal) || priceVal < 0) {
          errors.price = 'Price must be a valid non-negative number.';
        } else if (forSubmit && priceVal <= 0) {
          errors.price = 'Price must be greater than 0 before submitting for review.';
        }
      } else if (forSubmit) {
        errors.price = 'Price is required before submitting for review.';
      }
    }

    if (targetStep === 2 || forSubmit) {
      if (forSubmit && form.city.trim().length < 2) {
        errors.city = 'City is required before submitting for review.';
      }
      if (form.areaSqm.trim() !== '') {
        const areaVal = Number(form.areaSqm);
        if (!Number.isFinite(areaVal) || areaVal < 0) {
          errors.areaSqm = 'Area must be a valid non-negative number.';
        } else if (forSubmit && areaVal <= 0) {
          errors.areaSqm = 'Area must be greater than 0 before submitting for review.';
        }
      } else if (forSubmit) {
        errors.areaSqm = 'Area (sqm) is required before submitting for review.';
      }
      for (const [key, label] of [
        ['rooms', 'Rooms'],
        ['bathrooms', 'Bathrooms'],
        ['propertyAge', 'Property age'],
      ] as const) {
        if (form[key].trim() !== '') {
          const val = Number(form[key]);
          if (!Number.isInteger(val) || val < 0) {
            errors[key] = `${label} must be a non-negative whole number.`;
          }
        }
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    setError(null);
    if (!validateStep(step, false)) {
      return;
    }
    setStep((prev) => (prev < 4 ? ((prev + 1) as StepNumber) : prev));
  };

  const handleBack = () => {
    setError(null);
    setStep((prev) => (prev > 1 ? ((prev - 1) as StepNumber) : prev));
  };

  const handleAddLocalImages = (items: LocalImageItem[]) => {
    setLocalImages((prev) => {
      const next = [...prev, ...items];
      if (!primaryLocalId && existingImages.length === 0 && next.length > 0) {
        setPrimaryLocalId(next[0].id);
      }
      return next;
    });
  };

  const handleRemoveLocalImage = (removeId: string) => {
    setLocalImages((prev) => {
      const target = prev.find((i) => i.id === removeId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((i) => i.id !== removeId);
      if (primaryLocalId === removeId) {
        setPrimaryLocalId(existingImages.length === 0 && next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  };

  const handleSelectPrimaryExisting = async (imageId: string) => {
    if (!id) return;
    setError(null);
    setSaving(true);
    try {
      const updated = await propertyService.setPrimaryImage(id, imageId);
      setExistingImages(updated);
      setPrimaryLocalId(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update main image.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveExistingImage = async (imageId: string) => {
    if (!id) return;
    setError(null);
    setSaving(true);
    try {
      await propertyService.deleteImage(id, imageId);
      const refreshed = await propertyService.getForManagement(id);
      setExistingImages(refreshed.images || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove image.');
    } finally {
      setSaving(false);
    }
  };

  const buildPayload = (submitForReview: boolean): PropertyPayload => {
    const payload: PropertyPayload = {
      title: form.title.trim(),
      propertyType: form.propertyType,
      purpose: form.purpose,
      currency: form.currency,
      facilities: form.facilities,
    };

    if (form.description.trim()) payload.description = form.description.trim();
    if (form.price.trim() !== '') payload.price = Number(form.price);
    if (form.city.trim()) payload.city = form.city.trim();
    if (form.district.trim()) payload.district = form.district.trim();
    if (form.address.trim()) payload.address = form.address.trim();
    if (form.areaSqm.trim() !== '') payload.areaSqm = Number(form.areaSqm);
    if (form.rooms.trim() !== '') payload.rooms = Number(form.rooms);
    if (form.bathrooms.trim() !== '') payload.bathrooms = Number(form.bathrooms);
    if (form.propertyAge.trim() !== '') payload.propertyAge = Number(form.propertyAge);
    if (form.finishingCondition) payload.finishingCondition = form.finishingCondition;
    if (!isEditMode) payload.submitForReview = submitForReview;

    return payload;
  };

  const handleSave = async (submitForReview: boolean) => {
    setError(null);
    setErrorDetails(undefined);
    setSuccess(null);

    if (submitForReview && !validateStep(1, true)) {
      setError('Please complete all required fields before submitting for review.');
      return;
    }
    if (!submitForReview && form.title.trim().length < 3) {
      setFieldErrors({ title: 'Property title must be at least 3 characters to save a draft.' });
      setStep(1);
      return;
    }

    setSaving(true);
    try {
      let propertyId = id;
      if (isEditMode && propertyId) {
        const updateData = buildPayload(false);
        delete updateData.submitForReview;
        await propertyService.update(propertyId, updateData);
      } else {
        // Save as draft first if we need to upload images before submitting for review
        const created = await propertyService.create(
          buildPayload(localImages.length === 0 ? submitForReview : false),
        );
        propertyId = created.id;
      }

      if (propertyId && localImages.length > 0) {
        const primaryIndex = primaryLocalId
          ? localImages.findIndex((i) => i.id === primaryLocalId)
          : -1;
        await propertyService.uploadImages(
          propertyId,
          localImages.map((i) => i.file),
          primaryIndex >= 0 ? primaryIndex : undefined,
        );
      }

      if (propertyId && submitForReview && (isEditMode || localImages.length > 0)) {
        await propertyService.submitForReview(propertyId);
      }

      setSuccess(
        submitForReview
          ? 'Property submitted for admin review!'
          : isEditMode
            ? 'Property changes saved.'
            : 'Property saved as draft.',
      );
      setTimeout(() => {
        navigate('/owner/dashboard', { replace: true });
      }, 600);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setErrorDetails(err.errors);
      } else {
        setError('Unable to save property. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading property..." />;

  const primaryPreview = (() => {
    const localMatch = primaryLocalId
      ? localImages.find((i) => i.id === primaryLocalId)
      : undefined;
    if (localMatch) return localMatch.previewUrl;
    const existingPrimary = existingImages.find((i) => i.isPrimary) ?? existingImages[0];
    if (existingPrimary) return resolveMediaUrl(existingPrimary.url);
    return localImages[0]?.previewUrl ?? '';
  })();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isEditMode ? 'Edit Property' : 'Add New Property'}</h1>
          <p>Complete the four-step wizard to save as a draft or submit for review.</p>
        </div>
        <Link to="/owner/dashboard">
          <Button variant="secondary">Back to Owner Dashboard</Button>
        </Link>
      </div>

      {currentStatus === 'REJECTED' && moderationNote && (
        <Alert
          variant="error"
          message={`Previous review feedback: ${moderationNote}`}
        />
      )}
      {error && <Alert variant="error" message={error} errors={errorDetails} />}
      {success && <Alert variant="success" message={success} />}

      <div className="stepper" role="tablist" aria-label="Property submission steps">
        {STEPS.map((s) => (
          <button
            key={s.number}
            type="button"
            className={`step-pill ${step === s.number ? 'active' : step > s.number ? 'done' : ''}`}
            onClick={() => setStep(s.number)}
          >
            <span className="step-index">{s.number}</span>
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      <Card>
        {step === 1 && (
          <div className="form-stack">
            <h2 className="card-title">Step 1 — Basic Information</h2>
            <Input
              label="Property title *"
              name="title"
              placeholder="e.g. Modern 4-Bedroom Villa in Al Yasmin"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              error={fieldErrors.title}
            />
            <div className="field">
              <label htmlFor="prop-description">Description *</label>
              <textarea
                id="prop-description"
                className="textarea"
                rows={4}
                placeholder="Describe key highlights, layout, surroundings, and condition..."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
              {fieldErrors.description && (
                <span className="field-error">{fieldErrors.description}</span>
              )}
            </div>
            <div className="form-grid">
              <Select
                label="Property type *"
                name="propertyType"
                value={form.propertyType}
                onChange={(e) => updateField('propertyType', e.target.value as PropertyType)}
                options={PROPERTY_TYPE_OPTIONS}
              />
              <Select
                label="Sale or Rent *"
                name="purpose"
                value={form.purpose}
                onChange={(e) => updateField('purpose', e.target.value as ListingPurpose)}
                options={LISTING_PURPOSE_OPTIONS}
              />
              <Input
                label="Price *"
                name="price"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 1500000"
                value={form.price}
                onChange={(e) => updateField('price', e.target.value)}
                error={fieldErrors.price}
              />
              <Select
                label="Currency"
                name="currency"
                value={form.currency}
                onChange={(e) => updateField('currency', e.target.value)}
                options={CURRENCY_OPTIONS.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="form-stack">
            <h2 className="card-title">Step 2 — Location and Specifications</h2>
            <div className="form-grid">
              <Input
                label="City *"
                name="city"
                placeholder="e.g. Riyadh"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                error={fieldErrors.city}
              />
              <Input
                label="District"
                name="district"
                placeholder="e.g. Al Yasmin"
                value={form.district}
                onChange={(e) => updateField('district', e.target.value)}
              />
              <Input
                label="Address"
                name="address"
                placeholder="Street name or landmark"
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
              />
              <Input
                label="Area (sqm) *"
                name="areaSqm"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 320"
                value={form.areaSqm}
                onChange={(e) => updateField('areaSqm', e.target.value)}
                error={fieldErrors.areaSqm}
              />
              <Input
                label="Rooms"
                name="rooms"
                type="number"
                min="0"
                placeholder="e.g. 4"
                value={form.rooms}
                onChange={(e) => updateField('rooms', e.target.value)}
                error={fieldErrors.rooms}
              />
              <Input
                label="Bathrooms"
                name="bathrooms"
                type="number"
                min="0"
                placeholder="e.g. 3"
                value={form.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
                error={fieldErrors.bathrooms}
              />
              <Input
                label="Property age (years)"
                name="propertyAge"
                type="number"
                min="0"
                placeholder="0 for brand new"
                value={form.propertyAge}
                onChange={(e) => updateField('propertyAge', e.target.value)}
                error={fieldErrors.propertyAge}
              />
              <Select
                label="Finishing condition"
                name="finishingCondition"
                value={form.finishingCondition}
                onChange={(e) =>
                  updateField('finishingCondition', e.target.value as FinishingCondition | '')
                }
                options={[
                  { value: '', label: 'Select condition (optional)' },
                  ...FINISHING_CONDITION_OPTIONS,
                ]}
              />
            </div>

            <div className="field">
              <label>Facilities</label>
              <div className="chip-grid">
                {FACILITY_OPTIONS.map((facility) => {
                  const active = form.facilities.includes(facility);
                  return (
                    <button
                      type="button"
                      key={facility}
                      className={`facility-chip ${active ? 'selected' : ''}`}
                      onClick={() => toggleFacility(facility)}
                    >
                      {active ? '✓ ' : ''}
                      {facility}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="form-stack">
            <h2 className="card-title">Step 3 — Media Upload</h2>
            <ImageUploader
              existingImages={existingImages}
              localImages={localImages}
              primaryLocalId={primaryLocalId}
              onAddLocalImages={handleAddLocalImages}
              onRemoveLocalImage={handleRemoveLocalImage}
              onSelectPrimaryLocal={(localId) => setPrimaryLocalId(localId)}
              onRemoveExistingImage={isEditMode ? (imgId) => void handleRemoveExistingImage(imgId) : undefined}
              onSelectPrimaryExisting={
                isEditMode ? (imgId) => void handleSelectPrimaryExisting(imgId) : undefined
              }
              busy={saving}
            />
          </div>
        )}

        {step === 4 && (
          <div className="form-stack">
            <h2 className="card-title">Step 4 — Review and Submit</h2>

            <div className="summary-section">
              <div className="summary-header">
                <h3>Basic Information</h3>
                <Button size="sm" variant="secondary" onClick={() => setStep(1)}>
                  Edit
                </Button>
              </div>
              <div className="summary-grid">
                <div>
                  <small>Title</small>
                  <div>{form.title || '—'}</div>
                </div>
                <div>
                  <small>Type / Purpose</small>
                  <div>
                    {form.propertyType} · {form.purpose}
                  </div>
                </div>
                <div>
                  <small>Price</small>
                  <div>
                    {form.price ? `${formatCurrency(form.price)} ${form.currency}` : '—'}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <small style={{ color: 'var(--muted)' }}>Description</small>
                <p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>
                  {form.description || '—'}
                </p>
              </div>
            </div>

            <div className="summary-section">
              <div className="summary-header">
                <h3>Location &amp; Specifications</h3>
                <Button size="sm" variant="secondary" onClick={() => setStep(2)}>
                  Edit
                </Button>
              </div>
              <div className="summary-grid">
                <div>
                  <small>City / District</small>
                  <div>{[form.city, form.district].filter(Boolean).join(', ') || '—'}</div>
                </div>
                <div>
                  <small>Address</small>
                  <div>{form.address || '—'}</div>
                </div>
                <div>
                  <small>Area</small>
                  <div>{form.areaSqm ? `${form.areaSqm} sqm` : '—'}</div>
                </div>
                <div>
                  <small>Rooms / Bathrooms</small>
                  <div>
                    {form.rooms || '—'} rooms · {form.bathrooms || '—'} baths
                  </div>
                </div>
                <div>
                  <small>Age / Finishing</small>
                  <div>
                    {form.propertyAge !== '' ? `${form.propertyAge} yrs` : '—'} ·{' '}
                    {form.finishingCondition || '—'}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {form.facilities.length > 0 ? (
                  form.facilities.map((f) => (
                    <Badge key={f} tone="info">
                      {f}
                    </Badge>
                  ))
                ) : (
                  <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                    No facilities selected
                  </span>
                )}
              </div>
            </div>

            <div className="summary-section">
              <div className="summary-header">
                <h3>Media ({existingImages.length + localImages.length} images)</h3>
                <Button size="sm" variant="secondary" onClick={() => setStep(3)}>
                  Edit
                </Button>
              </div>
              {primaryPreview ? (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img
                    src={primaryPreview}
                    alt="Main property preview"
                    className="summary-thumb"
                  />
                  <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    {existingImages.length} uploaded · {localImages.length} ready to upload
                  </div>
                </div>
              ) : (
                <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>
                  No images added yet (you can still save as a draft and upload later).
                </span>
              )}
            </div>
          </div>
        )}

        <div className="wizard-actions">
          <Button variant="secondary" disabled={step === 1 || saving} onClick={handleBack}>
            Previous
          </Button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {step < 4 ? (
              <Button onClick={handleNext}>Next step</Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => void handleSave(false)}
                >
                  {saving ? 'Saving...' : isEditMode ? 'Save changes' : 'Save as Draft'}
                </Button>
                <Button disabled={saving} onClick={() => void handleSave(true)}>
                  {saving ? 'Submitting...' : 'Submit for Review'}
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
