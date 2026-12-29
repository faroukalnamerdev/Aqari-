/**
 * Domain Layer — Business Rules (ai-valuation)
 * Pure, framework-agnostic rules governing valuation validation, normalization,
 * confidence classification, and disclaimer integrity.
 */
import type {
  MissingIntegrationInfo,
  ValuationEngineResult,
  ValuationInput,
} from '../entities/index';

export function deriveConfidenceLabel(
  score: number | null | undefined,
): 'high' | 'medium' | 'low' | null {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return null;
  }
  if (score < 0 || score > 100) {
    return null;
  }
  if (score >= 75) {
    return 'high';
  }
  if (score >= 50) {
    return 'medium';
  }
  return 'low';
}

export function normalizeFacilities(facilities: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of facilities) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(trimmed);
    }
  }
  return normalized;
}

export function validateValuationInputInvariants(input: ValuationInput): void {
  if (!Number.isFinite(input.areaSqm) || input.areaSqm <= 0) {
    throw new Error('Property area must be a positive number.');
  }
  if (!Number.isInteger(input.rooms) || input.rooms < 0) {
    throw new Error('Rooms count must be a non-negative integer.');
  }
  if (!Number.isInteger(input.bathrooms) || input.bathrooms < 0) {
    throw new Error('Bathrooms count must be a non-negative integer.');
  }
  if (!Number.isInteger(input.propertyAgeYears) || input.propertyAgeYears < 0) {
    throw new Error('Property age must be a non-negative integer.');
  }
  if (!input.city.trim() || !input.location.trim()) {
    throw new Error('City and location are required.');
  }
}

export function validateEngineResultInvariants(
  result: ValuationEngineResult,
): void {
  if (
    !Number.isFinite(result.estimatedPrice) ||
    !Number.isFinite(result.minEstimatedPrice) ||
    !Number.isFinite(result.maxEstimatedPrice)
  ) {
    throw new Error('Valuation engine returned non-numeric price values.');
  }
  if (result.estimatedPrice <= 0 || result.minEstimatedPrice <= 0) {
    throw new Error('Valuation engine returned non-positive price values.');
  }
  if (result.minEstimatedPrice > result.maxEstimatedPrice) {
    throw new Error(
      'Valuation engine returned minEstimatedPrice greater than maxEstimatedPrice.',
    );
  }
  if (
    result.confidenceScore !== null &&
    (result.confidenceScore < 0 || result.confidenceScore > 100)
  ) {
    throw new Error(
      'Valuation engine returned a confidence score outside [0, 100].',
    );
  }
}

export function buildMissingIntegrationInfo(
  requiredEnvVars: string[],
  expectedEndpoint: string,
): MissingIntegrationInfo {
  return {
    requiredEnvVars,
    expectedEndpoint,
    expectedResponseFields: [
      'estimatedPrice',
      'minEstimatedPrice',
      'maxEstimatedPrice',
      'currency',
      'confidenceScore (optional, 0..100 or 0..1)',
      'confidenceLabel (optional)',
      'factors (optional: [{ name, impact, weight?, description? }])',
      'marketComparison (optional: [{ label, price, currency, areaSqm?, city?, location?, propertyId?, source? }])',
      'providerName (optional)',
      'modelVersion (optional)',
    ],
    reason:
      'No AI valuation model or external valuation microservice is currently configured. Market estimates and confidence metrics are intentionally withheld rather than fabricated.',
  };
}
