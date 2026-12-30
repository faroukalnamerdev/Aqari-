/**
 * Domain Layer — Entities & Value Objects (ai-valuation)
 * Framework-agnostic types and ports for AI Property Valuation.
 */

export const AI_VALUATION_DISCLAIMER =
  'هذا التقييم تقديري بواسطة الذكاء الاصطناعي ولا يُعد تقييماً رسمياً معتمداً.';

export const PROPERTY_TYPES = [
  'APARTMENT',
  'VILLA',
  'TOWNHOUSE',
  'DUPLEX',
  'STUDIO',
  'PENTHOUSE',
  'OFFICE',
  'RETAIL',
  'LAND',
  'WAREHOUSE',
  'BUILDING',
] as const;
export type PropertyTypeValue = (typeof PROPERTY_TYPES)[number];

export const LISTING_TYPES = ['SALE', 'RENT'] as const;
export type ListingTypeValue = (typeof LISTING_TYPES)[number];

export const FINISHING_CONDITIONS = [
  'UNFINISHED',
  'SEMI_FINISHED',
  'STANDARD',
  'SUPER_LUX',
  'ULTRA_LUX',
  'FURNISHED',
] as const;
export type FinishingConditionValue = (typeof FINISHING_CONDITIONS)[number];

export const SUPPORTED_CURRENCIES = [
  'SAR',
  'AED',
  'EGP',
  'USD',
  'EUR',
  'JOD',
  'KWD',
  'QAR',
  'SYP',
] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export type ValuationProviderStatusValue =
  | 'CONNECTED'
  | 'UNCONFIGURED'
  | 'ERROR';

export interface ValuationFactor {
  name: string;
  impact: 'positive' | 'negative' | 'neutral';
  weight?: number;
  description?: string;
}

export interface MarketComparisonItem {
  label: string;
  price: number;
  currency: string;
  areaSqm?: number;
  city?: string;
  location?: string;
  propertyId?: string;
  source?: string;
}

export interface ValuationInput {
  propertyId?: string;
  propertyType: PropertyTypeValue;
  listingType: ListingTypeValue;
  city: string;
  location: string;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  propertyAgeYears: number;
  finishingCondition: FinishingConditionValue;
  facilities: string[];
  currency: CurrencyCode;
}

export interface MissingIntegrationInfo {
  requiredEnvVars: string[];
  expectedEndpoint: string;
  expectedResponseFields: string[];
  reason: string;
}

export interface ValuationRecord {
  id: string;
  userId: string;
  propertyId: string | null;
  propertyType: PropertyTypeValue;
  listingType: ListingTypeValue;
  city: string;
  location: string;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  propertyAgeYears: number;
  finishingCondition: FinishingConditionValue;
  facilities: string[];
  currency: string;
  estimatedPrice: number | null;
  minEstimatedPrice: number | null;
  maxEstimatedPrice: number | null;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: ValuationFactor[];
  marketComparison: MarketComparisonItem[];
  providerStatus: ValuationProviderStatusValue;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: boolean;
  createdAt: Date;
}

export interface ValuationEstimateOutput {
  id: string | null;
  persisted: boolean;
  input: ValuationInput;
  estimatedPrice: number | null;
  minEstimatedPrice: number | null;
  maxEstimatedPrice: number | null;
  currency: string;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: ValuationFactor[];
  marketComparison: MarketComparisonItem[];
  providerStatus: ValuationProviderStatusValue;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: true;
  missingIntegration?: MissingIntegrationInfo;
  errorMessage?: string;
  createdAt: string;
}

export interface ValuationEngineResult {
  estimatedPrice: number;
  minEstimatedPrice: number;
  maxEstimatedPrice: number;
  currency: string;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: ValuationFactor[];
  marketComparison: MarketComparisonItem[];
  providerName: string | null;
  modelVersion: string | null;
}

export interface ValuationEngineStatus {
  configured: boolean;
  providerName: string | null;
  endpointConfigured: boolean;
  apiKeyConfigured: boolean;
  requiredEnvVars: string[];
  expectedEndpoint: string;
}

export interface ValuationEnginePort {
  isConfigured(): boolean;
  getIntegrationStatus(): ValuationEngineStatus;
  estimateProperty(input: ValuationInput): Promise<ValuationEngineResult>;
}

export interface CreateValuationRecordInput {
  userId: string;
  propertyId: string | null;
  propertyType: PropertyTypeValue;
  listingType: ListingTypeValue;
  city: string;
  location: string;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  propertyAgeYears: number;
  finishingCondition: FinishingConditionValue;
  facilities: string[];
  currency: string;
  estimatedPrice: number | null;
  minEstimatedPrice: number | null;
  maxEstimatedPrice: number | null;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: ValuationFactor[];
  marketComparison: MarketComparisonItem[];
  providerStatus: ValuationProviderStatusValue;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: boolean;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AiValuationRepositoryPort {
  isAvailable(): boolean;
  create(data: CreateValuationRecordInput): Promise<ValuationRecord>;
  findByUser(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<ValuationRecord>>;
  findByIdForUser(id: string, userId: string): Promise<ValuationRecord | null>;
}

export const VALUATION_ENGINE_PORT = Symbol('VALUATION_ENGINE_PORT');
export const AI_VALUATION_REPOSITORY_PORT = Symbol(
  'AI_VALUATION_REPOSITORY_PORT',
);
