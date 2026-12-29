/**
 * Application Layer — Use Cases (ai-valuation)
 */
import {
  AI_VALUATION_DISCLAIMER,
  type AiValuationRepositoryPort,
  type PaginationOptions,
  type ValuationEstimateOutput,
  type ValuationEnginePort,
  type ValuationInput,
  type ValuationRecord,
} from '../../domain/entities/index';
import {
  buildMissingIntegrationInfo,
  deriveConfidenceLabel,
  normalizeFacilities,
  validateEngineResultInvariants,
  validateValuationInputInvariants,
} from '../../domain/rules/index';
import type { ValuationHistoryResponseDto } from '../dto/index';

export class EstimatePropertyValuationUseCase {
  private readonly engine: ValuationEnginePort;
  private readonly repository: AiValuationRepositoryPort;

  constructor(
    engine: ValuationEnginePort,
    repository: AiValuationRepositoryPort,
  ) {
    this.engine = engine;
    this.repository = repository;
  }

  async execute(
    userId: string,
    rawInput: ValuationInput,
  ): Promise<ValuationEstimateOutput> {
    const input: ValuationInput = {
      ...rawInput,
      city: rawInput.city.trim(),
      location: rawInput.location.trim(),
      facilities: normalizeFacilities(rawInput.facilities ?? []),
    };
    validateValuationInputInvariants(input);

    const status = this.engine.getIntegrationStatus();

    // When no AI valuation model / external service is configured, DO NOT invent market data.
    if (!this.engine.isConfigured()) {
      const missingIntegration = buildMissingIntegrationInfo(
        status.requiredEnvVars,
        status.expectedEndpoint,
      );

      let savedRecord: ValuationRecord | null = null;
      if (this.repository.isAvailable()) {
        savedRecord = await this.repository.create({
          userId,
          propertyId: input.propertyId ?? null,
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
          estimatedPrice: null,
          minEstimatedPrice: null,
          maxEstimatedPrice: null,
          confidenceScore: null,
          confidenceLabel: null,
          factors: [],
          marketComparison: [],
          providerStatus: 'UNCONFIGURED',
          providerName: null,
          modelVersion: null,
          disclaimer: AI_VALUATION_DISCLAIMER,
          isEstimate: true,
        });
      }

      return {
        id: savedRecord?.id ?? null,
        persisted: Boolean(savedRecord),
        input,
        estimatedPrice: null,
        minEstimatedPrice: null,
        maxEstimatedPrice: null,
        currency: input.currency,
        confidenceScore: null,
        confidenceLabel: null,
        factors: [],
        marketComparison: [],
        providerStatus: 'UNCONFIGURED',
        providerName: null,
        modelVersion: null,
        disclaimer: AI_VALUATION_DISCLAIMER,
        isEstimate: true,
        missingIntegration,
        createdAt: savedRecord?.createdAt.toISOString() ?? new Date().toISOString(),
      };
    }

    const result = await this.engine.estimateProperty(input);
    validateEngineResultInvariants(result);

    const confidenceLabel =
      result.confidenceLabel ?? deriveConfidenceLabel(result.confidenceScore);

    let savedRecord: ValuationRecord | null = null;
    if (this.repository.isAvailable()) {
      savedRecord = await this.repository.create({
        userId,
        propertyId: input.propertyId ?? null,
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
        currency: result.currency,
        estimatedPrice: result.estimatedPrice,
        minEstimatedPrice: result.minEstimatedPrice,
        maxEstimatedPrice: result.maxEstimatedPrice,
        confidenceScore: result.confidenceScore,
        confidenceLabel,
        factors: result.factors,
        marketComparison: result.marketComparison,
        providerStatus: 'CONNECTED',
        providerName: result.providerName,
        modelVersion: result.modelVersion,
        disclaimer: AI_VALUATION_DISCLAIMER,
        isEstimate: true,
      });
    }

    return {
      id: savedRecord?.id ?? null,
      persisted: Boolean(savedRecord),
      input,
      estimatedPrice: result.estimatedPrice,
      minEstimatedPrice: result.minEstimatedPrice,
      maxEstimatedPrice: result.maxEstimatedPrice,
      currency: result.currency,
      confidenceScore: result.confidenceScore,
      confidenceLabel,
      factors: result.factors,
      marketComparison: result.marketComparison,
      providerStatus: 'CONNECTED',
      providerName: result.providerName,
      modelVersion: result.modelVersion,
      disclaimer: AI_VALUATION_DISCLAIMER,
      isEstimate: true,
      createdAt: savedRecord?.createdAt.toISOString() ?? new Date().toISOString(),
    };
  }
}

export class GetValuationHistoryUseCase {
  private readonly repository: AiValuationRepositoryPort;

  constructor(repository: AiValuationRepositoryPort) {
    this.repository = repository;
  }

  async execute(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<ValuationHistoryResponseDto> {
    if (!this.repository.isAvailable()) {
      return {
        supported: false,
        items: [],
        total: 0,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: 0,
        disclaimer: AI_VALUATION_DISCLAIMER,
        unavailableReason:
          'Valuation history persistence is unavailable until Prisma client generation and database migrations are completed.',
      };
    }

    const result = await this.repository.findByUser(userId, pagination);
    return {
      supported: true,
      ...result,
      disclaimer: AI_VALUATION_DISCLAIMER,
    };
  }
}

export class GetValuationByIdUseCase {
  private readonly repository: AiValuationRepositoryPort;

  constructor(repository: AiValuationRepositoryPort) {
    this.repository = repository;
  }

  async execute(id: string, userId: string): Promise<ValuationRecord | null> {
    if (!this.repository.isAvailable()) {
      return null;
    }
    return this.repository.findByIdForUser(id, userId);
  }
}
