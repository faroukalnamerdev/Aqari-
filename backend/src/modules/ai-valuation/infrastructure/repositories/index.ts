/**
 * Infrastructure Layer — Repositories & Adapters (ai-valuation)
 * Wraps PrismaService and AiAdapterService behind domain ports.
 */
import { Injectable } from '@nestjs/common';
import { AiAdapterService } from '../../../../infrastructure/ai-adapter/ai-adapter.service';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  AiValuationRepositoryPort,
  CreateValuationRecordInput,
  FinishingConditionValue,
  ListingTypeValue,
  MarketComparisonItem,
  PaginatedResult,
  PaginationOptions,
  PropertyTypeValue,
  ValuationEnginePort,
  ValuationEngineResult,
  ValuationEngineStatus,
  ValuationFactor,
  ValuationInput,
  ValuationProviderStatusValue,
  ValuationRecord,
} from '../../domain/entities/index';

interface RawPrismaAiValuation {
  id: string;
  userId: string;
  propertyId: string | null;
  propertyType: string;
  listingType: string;
  city: string;
  location: string;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  propertyAgeYears: number;
  finishingCondition: string;
  facilities: string[];
  currency: string;
  estimatedPrice: unknown;
  minEstimatedPrice: unknown;
  maxEstimatedPrice: unknown;
  confidenceScore: number | null;
  confidenceLabel: string | null;
  factors: unknown;
  marketComparison: unknown;
  providerStatus: string;
  providerName: string | null;
  modelVersion: string | null;
  disclaimer: string;
  isEstimate: boolean;
  createdAt: Date;
}

interface PrismaAiValuationDelegate {
  create(args: { data: Record<string, unknown> }): Promise<RawPrismaAiValuation>;
  findMany(args: {
    where: Record<string, unknown>;
    orderBy: Record<string, 'asc' | 'desc'>;
    skip: number;
    take: number;
  }): Promise<RawPrismaAiValuation[]>;
  count(args: { where: Record<string, unknown> }): Promise<number>;
  findFirst(args: {
    where: Record<string, unknown>;
  }): Promise<RawPrismaAiValuation | null>;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function mapRawRecord(raw: RawPrismaAiValuation): ValuationRecord {
  return {
    id: raw.id,
    userId: raw.userId,
    propertyId: raw.propertyId,
    propertyType: raw.propertyType as PropertyTypeValue,
    listingType: raw.listingType as ListingTypeValue,
    city: raw.city,
    location: raw.location,
    areaSqm: raw.areaSqm,
    rooms: raw.rooms,
    bathrooms: raw.bathrooms,
    propertyAgeYears: raw.propertyAgeYears,
    finishingCondition: raw.finishingCondition as FinishingConditionValue,
    facilities: Array.isArray(raw.facilities) ? raw.facilities : [],
    currency: raw.currency,
    estimatedPrice: toNullableNumber(raw.estimatedPrice),
    minEstimatedPrice: toNullableNumber(raw.minEstimatedPrice),
    maxEstimatedPrice: toNullableNumber(raw.maxEstimatedPrice),
    confidenceScore: raw.confidenceScore,
    confidenceLabel: raw.confidenceLabel,
    factors: Array.isArray(raw.factors) ? (raw.factors as ValuationFactor[]) : [],
    marketComparison: Array.isArray(raw.marketComparison)
      ? (raw.marketComparison as MarketComparisonItem[])
      : [],
    providerStatus: raw.providerStatus as ValuationProviderStatusValue,
    providerName: raw.providerName,
    modelVersion: raw.modelVersion,
    disclaimer: raw.disclaimer,
    isEstimate: raw.isEstimate,
    createdAt: raw.createdAt instanceof Date ? raw.createdAt : new Date(raw.createdAt),
  };
}

@Injectable()
export class PrismaAiValuationRepository implements AiValuationRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private get delegate(): PrismaAiValuationDelegate | undefined {
    const candidate = this.prisma as unknown as {
      aiValuation?: PrismaAiValuationDelegate;
    };
    return candidate?.aiValuation;
  }

  isAvailable(): boolean {
    return typeof this.delegate?.create === 'function';
  }

  async create(data: CreateValuationRecordInput): Promise<ValuationRecord> {
    if (!this.delegate) {
      throw new Error('Prisma aiValuation delegate is not initialized.');
    }
    const created = await this.delegate.create({
      data: {
        ...data,
      },
    });
    return mapRawRecord(created);
  }

  async findByUser(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<PaginatedResult<ValuationRecord>> {
    if (!this.delegate) {
      throw new Error('Prisma aiValuation delegate is not initialized.');
    }
    const where = { userId };
    const skip = (pagination.page - 1) * pagination.limit;

    const [rows, total] = await Promise.all([
      this.delegate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pagination.limit,
      }),
      this.delegate.count({ where }),
    ]);

    return {
      items: rows.map(mapRawRecord),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / pagination.limit),
    };
  }

  async findByIdForUser(
    id: string,
    userId: string,
  ): Promise<ValuationRecord | null> {
    if (!this.delegate) {
      throw new Error('Prisma aiValuation delegate is not initialized.');
    }
    const row = await this.delegate.findFirst({
      where: { id, userId },
    });
    return row ? mapRawRecord(row) : null;
  }
}

@Injectable()
export class ExternalAiValuationEngineAdapter implements ValuationEnginePort {
  constructor(private readonly aiAdapter: AiAdapterService) {}

  isConfigured(): boolean {
    return this.aiAdapter.isConfigured();
  }

  getIntegrationStatus(): ValuationEngineStatus {
    return this.aiAdapter.getIntegrationStatus();
  }

  async estimateProperty(input: ValuationInput): Promise<ValuationEngineResult> {
    const response = await this.aiAdapter.estimateProperty({
      propertyId: input.propertyId,
      propertyType: input.propertyType,
      listingType: input.listingType,
      city: input.city,
      location: input.location,
      areaSqm: input.areaSqm,
      rooms: input.rooms,
      bathrooms: input.bathrooms,
      propertyAgeYears: input.propertyAgeYears,
      finishingCondition: input.finishingCondition,
      facilities: input.facilities,
      currency: input.currency,
    });

    return {
      estimatedPrice: response.estimatedPrice,
      minEstimatedPrice: response.minEstimatedPrice,
      maxEstimatedPrice: response.maxEstimatedPrice,
      currency: response.currency,
      confidenceScore: response.confidenceScore ?? null,
      confidenceLabel: response.confidenceLabel ?? null,
      factors: response.factors ?? [],
      marketComparison: response.marketComparison ?? [],
      providerName: response.providerName ?? null,
      modelVersion: response.modelVersion ?? null,
    };
  }
}
