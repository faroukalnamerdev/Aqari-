/**
 * Pure, framework-agnostic helpers for Favorites & Property Comparison.
 */
import {
  MAX_COMPARE_PROPERTIES,
  type ComparisonMetrics,
  type PropertySummary,
} from './types/index.ts';

function toOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function normalizePropertyResponse(
  raw: Record<string, unknown>,
): PropertySummary {
  const images = Array.isArray(raw.images) ? raw.images : [];
  const firstImage = images[0] as Record<string, unknown> | string | undefined;
  const imageUrl =
    typeof raw.imageUrl === 'string'
      ? raw.imageUrl
      : typeof firstImage === 'string'
        ? firstImage
        : typeof firstImage?.url === 'string'
          ? firstImage.url
          : null;

  return {
    id: String(raw.id ?? ''),
    title: typeof raw.title === 'string' ? raw.title : undefined,
    price: toOptionalNumber(raw.price),
    currency: typeof raw.currency === 'string' ? raw.currency : null,
    listingType:
      typeof raw.listingType === 'string'
        ? raw.listingType
        : typeof raw.purpose === 'string'
          ? raw.purpose
          : null,
    propertyType:
      typeof raw.propertyType === 'string'
        ? raw.propertyType
        : typeof raw.type === 'string'
          ? raw.type
          : null,
    city: typeof raw.city === 'string' ? raw.city : null,
    location:
      typeof raw.location === 'string'
        ? raw.location
        : typeof raw.address === 'string'
          ? raw.address
          : null,
    areaSqm: toOptionalNumber(raw.areaSqm ?? raw.area),
    rooms: toOptionalNumber(raw.rooms ?? raw.bedrooms),
    bathrooms: toOptionalNumber(raw.bathrooms),
    finishingCondition:
      typeof raw.finishingCondition === 'string'
        ? raw.finishingCondition
        : typeof raw.finishing === 'string'
          ? raw.finishing
          : null,
    facilities: Array.isArray(raw.facilities)
      ? raw.facilities.filter((item): item is string => typeof item === 'string')
      : [],
    imageUrl,
    status: typeof raw.status === 'string' ? raw.status : null,
  };
}

export function computeComparisonMetrics(
  properties: PropertySummary[],
): ComparisonMetrics {
  const currencies = Array.from(
    new Set(
      properties
        .map((p) => p.currency?.trim().toUpperCase())
        .filter((c): c is string => Boolean(c)),
    ),
  );
  const hasMixedCurrencies = currencies.length > 1;

  let minPricePropertyIds: string[] = [];
  if (!hasMixedCurrencies) {
    const priced = properties.filter(
      (p): p is PropertySummary & { price: number } =>
        typeof p.price === 'number' && Number.isFinite(p.price) && p.price > 0,
    );
    if (priced.length > 1) {
      const minPrice = Math.min(...priced.map((p) => p.price));
      minPricePropertyIds = priced
        .filter((p) => p.price === minPrice)
        .map((p) => p.id);
    }
  }

  let maxAreaPropertyIds: string[] = [];
  const sized = properties.filter(
    (p): p is PropertySummary & { areaSqm: number } =>
      typeof p.areaSqm === 'number' &&
      Number.isFinite(p.areaSqm) &&
      p.areaSqm > 0,
  );
  if (sized.length > 1) {
    const maxArea = Math.max(...sized.map((p) => p.areaSqm));
    maxAreaPropertyIds = sized
      .filter((p) => p.areaSqm === maxArea)
      .map((p) => p.id);
  }

  const facilitySet = new Set<string>();
  for (const property of properties) {
    for (const facility of property.facilities ?? []) {
      const trimmed = facility.trim();
      if (trimmed) {
        facilitySet.add(trimmed);
      }
    }
  }

  return {
    hasMixedCurrencies,
    currencies,
    minPricePropertyIds,
    maxAreaPropertyIds,
    allFacilities: Array.from(facilitySet).sort((a, b) => a.localeCompare(b)),
  };
}

export function canAddToComparison(
  selected: PropertySummary[],
  candidateId: string,
): { allowed: boolean; reason?: string } {
  if (selected.some((item) => item.id === candidateId)) {
    return { allowed: false, reason: 'هذا العقار مضاف بالفعل للمقارنة.' };
  }
  if (selected.length >= MAX_COMPARE_PROPERTIES) {
    return {
      allowed: false,
      reason: `يمكنك مقارنة ما يصل إلى ${MAX_COMPARE_PROPERTIES} عقارات كحد أقصى.`,
    };
  }
  return { allowed: true };
}
