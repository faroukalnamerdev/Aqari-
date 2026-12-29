/**
 * Application Layer — DTOs (ai-valuation)
 * Request validation contracts decorated with class-validator & class-transformer.
 */
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  FINISHING_CONDITIONS,
  LISTING_TYPES,
  PROPERTY_TYPES,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  type FinishingConditionValue,
  type ListingTypeValue,
  type PropertyTypeValue,
  type ValuationEstimateOutput,
  type ValuationRecord,
} from '../../domain/entities/index';

export class EstimateValuationDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  propertyId?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(PROPERTY_TYPES)
  propertyType: PropertyTypeValue;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(LISTING_TYPES)
  listingType: ListingTypeValue;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  location: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(1_000_000)
  areaSqm: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  rooms: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  bathrooms: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(200)
  propertyAgeYears: number;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(FINISHING_CONDITIONS)
  finishingCondition: FinishingConditionValue;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  facilities?: string[];

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(SUPPORTED_CURRENCIES)
  currency: CurrencyCode;
}

export class ValuationHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;
}

export interface ValuationHistoryResponseDto {
  supported: boolean;
  items: ValuationRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  disclaimer: string;
  unavailableReason?: string;
}

export interface ValuationStatusResponseDto {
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

export type { ValuationEstimateOutput };
