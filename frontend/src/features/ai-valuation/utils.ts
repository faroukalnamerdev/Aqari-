/**
 * Pure, framework-agnostic helpers for AI Valuation.
 */
import type {
  EstimateValuationPayload,
  ValuationFormErrors,
  ValuationFormValues,
} from '../types';

export function validateValuationForm(
  values: ValuationFormValues,
): ValuationFormErrors {
  const errors: ValuationFormErrors = {};

  if (!values.city.trim()) {
    errors.city = 'المدينة مطلوبة.';
  }
  if (!values.location.trim()) {
    errors.location = 'المنطقة أو الحي مطلوب.';
  }

  const area = Number(values.areaSqm);
  if (!values.areaSqm.trim() || !Number.isFinite(area) || area < 1) {
    errors.areaSqm = 'أدخل مساحة صالحة أكبر من صفر.';
  } else if (area > 1_000_000) {
    errors.areaSqm = 'المساحة المدخلة تتجاوز الحد المسموح.';
  }

  const rooms = Number(values.rooms);
  if (
    values.rooms.trim() === '' ||
    !Number.isInteger(rooms) ||
    rooms < 0 ||
    rooms > 100
  ) {
    errors.rooms = 'عدد الغرف يجب أن يكون رقماً صحيحاً بين 0 و 100.';
  }

  const bathrooms = Number(values.bathrooms);
  if (
    values.bathrooms.trim() === '' ||
    !Number.isInteger(bathrooms) ||
    bathrooms < 0 ||
    bathrooms > 100
  ) {
    errors.bathrooms = 'عدد الحمامات يجب أن يكون رقماً صحيحاً بين 0 و 100.';
  }

  const age = Number(values.propertyAgeYears);
  if (
    values.propertyAgeYears.trim() === '' ||
    !Number.isInteger(age) ||
    age < 0 ||
    age > 200
  ) {
    errors.propertyAgeYears = 'عمر العقار يجب أن يكون رقماً صحيحاً بين 0 و 200.';
  }

  return errors;
}

export function buildValuationPayload(
  values: ValuationFormValues,
): EstimateValuationPayload {
  return {
    ...(values.propertyId?.trim() ? { propertyId: values.propertyId.trim() } : {}),
    propertyType: values.propertyType,
    listingType: values.listingType,
    city: values.city.trim(),
    location: values.location.trim(),
    areaSqm: Number(values.areaSqm),
    rooms: Number(values.rooms),
    bathrooms: Number(values.bathrooms),
    propertyAgeYears: Number(values.propertyAgeYears),
    finishingCondition: values.finishingCondition,
    facilities: values.facilities,
    currency: values.currency,
  };
}

export function computePriceRangePercentages(
  estimatedPrice: number,
  minPrice: number,
  maxPrice: number,
): { markerPercent: number } {
  if (maxPrice <= minPrice) {
    return { markerPercent: 50 };
  }
  const ratio = (estimatedPrice - minPrice) / (maxPrice - minPrice);
  const clamped = Math.max(0, Math.min(1, ratio));
  return { markerPercent: Math.round(clamped * 1000) / 10 };
}
