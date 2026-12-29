/**
 * Feature: ai-valuation — types/
 */

export const AI_VALUATION_DISCLAIMER =
  'هذا التقييم تقديري بواسطة الذكاء الاصطناعي ولا يُعد تقييماً رسمياً معتمداً.';

export type PropertyTypeValue =
  | 'APARTMENT'
  | 'VILLA'
  | 'TOWNHOUSE'
  | 'DUPLEX'
  | 'STUDIO'
  | 'PENTHOUSE'
  | 'OFFICE'
  | 'RETAIL'
  | 'LAND'
  | 'WAREHOUSE'
  | 'BUILDING';

export type ListingTypeValue = 'SALE' | 'RENT';

export type FinishingConditionValue =
  | 'UNFINISHED'
  | 'SEMI_FINISHED'
  | 'STANDARD'
  | 'SUPER_LUX'
  | 'ULTRA_LUX'
  | 'FURNISHED';

export type CurrencyCode =
  | 'SAR'
  | 'AED'
  | 'EGP'
  | 'USD'
  | 'EUR'
  | 'JOD'
  | 'KWD'
  | 'QAR'
  | 'SYP';

export type ValuationProviderStatus = 'CONNECTED' | 'UNCONFIGURED' | 'ERROR';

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

export interface MissingIntegrationInfo {
  requiredEnvVars: string[];
  expectedEndpoint: string;
  expectedResponseFields: string[];
  reason: string;
}

export interface ValuationFormValues {
  propertyId?: string;
  propertyType: PropertyTypeValue;
  listingType: ListingTypeValue;
  city: string;
  location: string;
  areaSqm: string;
  rooms: string;
  bathrooms: string;
  propertyAgeYears: string;
  finishingCondition: FinishingConditionValue;
  facilities: string[];
  currency: CurrencyCode;
}

export interface EstimateValuationPayload {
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

export interface ValuationEstimateResponse {
  id: string | null;
  persisted: boolean;
  input: EstimateValuationPayload;
  estimatedPrice: number | null;
  minEstimatedPrice: number | null;
  maxEstimatedPrice: number | null;
  currency: string;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: ValuationFactor[];
  marketComparison: MarketComparisonItem[];
  providerStatus: ValuationProviderStatus;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: true;
  missingIntegration?: MissingIntegrationInfo;
  errorMessage?: string;
  createdAt: string;
}

export interface ValuationHistoryItem {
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
  providerStatus: ValuationProviderStatus;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: boolean;
  createdAt: string;
}

export interface ValuationHistoryResponse {
  supported: boolean;
  items: ValuationHistoryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  disclaimer: string;
  unavailableReason?: string;
}

export interface ValuationStatusResponse {
  configured: boolean;
  providerStatus: 'CONNECTED' | 'UNCONFIGURED';
  providerName: string | null;
  endpointConfigured: boolean;
  apiKeyConfigured: boolean;
  requiredEnvVars: string[];
  expectedEndpoint: string;
  historySupported: boolean;
  disclaimer: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export const PROPERTY_TYPE_OPTIONS: SelectOption<PropertyTypeValue>[] = [
  { value: 'APARTMENT', label: 'شقة' },
  { value: 'VILLA', label: 'فيلا' },
  { value: 'TOWNHOUSE', label: 'تاون هاوس' },
  { value: 'DUPLEX', label: 'دوبلكس' },
  { value: 'STUDIO', label: 'استوديو' },
  { value: 'PENTHOUSE', label: 'بنتهاوس' },
  { value: 'OFFICE', label: 'مكتب إداري' },
  { value: 'RETAIL', label: 'محل تجاري' },
  { value: 'LAND', label: 'أرض' },
  { value: 'WAREHOUSE', label: 'مستودع' },
  { value: 'BUILDING', label: 'مبنى كامل' },
];

export const LISTING_TYPE_OPTIONS: SelectOption<ListingTypeValue>[] = [
  { value: 'SALE', label: 'بيع' },
  { value: 'RENT', label: 'إيجار' },
];

export const FINISHING_CONDITION_OPTIONS: SelectOption<FinishingConditionValue>[] = [
  { value: 'UNFINISHED', label: 'بدون تشطيب (على الطوب)' },
  { value: 'SEMI_FINISHED', label: 'نصف تشطيب' },
  { value: 'STANDARD', label: 'تشطيب قياسي' },
  { value: 'SUPER_LUX', label: 'سوبر لوكس' },
  { value: 'ULTRA_LUX', label: 'ألترا لوكس' },
  { value: 'FURNISHED', label: 'مفروش بالكامل' },
];

export const CURRENCY_OPTIONS: SelectOption<CurrencyCode>[] = [
  { value: 'SAR', label: 'ريال سعودي (SAR)' },
  { value: 'AED', label: 'درهم إماراتي (AED)' },
  { value: 'EGP', label: 'جنيه مصري (EGP)' },
  { value: 'USD', label: 'دولار أمريكي (USD)' },
  { value: 'EUR', label: 'يورو (EUR)' },
  { value: 'JOD', label: 'دينار أردني (JOD)' },
  { value: 'KWD', label: 'دينار كويتي (KWD)' },
  { value: 'QAR', label: 'ريال قطري (QAR)' },
  { value: 'SYP', label: 'ليرة سورية (SYP)' },
];

export const FACILITY_OPTIONS: SelectOption<string>[] = [
  { value: 'parking', label: 'موقف سيارات' },
  { value: 'elevator', label: 'مصعد' },
  { value: 'security', label: 'أمن وحراسة' },
  { value: 'garden', label: 'حديقة' },
  { value: 'pool', label: 'مسبح' },
  { value: 'gym', label: 'نادي رياضي' },
  { value: 'balcony', label: 'شرفة / بلكونة' },
  { value: 'central_ac', label: 'تكييف مركزي' },
  { value: 'storage', label: 'غرفة تخزين' },
  { value: 'maid_room', label: 'غرفة خادمة' },
  { value: 'solar_energy', label: 'طاقة شمسية' },
  { value: 'smart_home', label: 'منزل ذكي' },
];

export type ValuationFormErrors = Partial<
  Record<
    | 'city'
    | 'location'
    | 'areaSqm'
    | 'rooms'
    | 'bathrooms'
    | 'propertyAgeYears'
    | 'general',
    string
  >
>;
