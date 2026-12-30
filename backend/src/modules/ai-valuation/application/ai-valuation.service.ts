import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  AI_VALUATION_DISCLAIMER,
  AI_VALUATION_REPOSITORY_PORT,
  VALUATION_ENGINE_PORT,
  type AiValuationRepositoryPort,
  type ValuationEnginePort,
  type ValuationEstimateOutput,
  type ValuationRecord,
} from '../domain/entities/index';
import { validateValuationInputInvariants } from '../domain/rules/index';
import type {
  EstimateValuationDto,
  ValuationHistoryQueryDto,
  ValuationHistoryResponseDto,
  ValuationStatusResponseDto,
} from './dto/index';
import {
  EstimatePropertyValuationUseCase,
  GetValuationByIdUseCase,
  GetValuationHistoryUseCase,
} from './use-cases/index';

/**
 * Application Layer (ai-valuation)
 * Orchestrates property valuation estimates, provider status, and user-scoped history.
 */
@Injectable()
export class AiValuationService {
  private readonly estimateUseCase: EstimatePropertyValuationUseCase;
  private readonly historyUseCase: GetValuationHistoryUseCase;
  private readonly getByIdUseCase: GetValuationByIdUseCase;

  constructor(
    @Inject(VALUATION_ENGINE_PORT)
    private readonly valuationEngine: ValuationEnginePort,
    @Inject(AI_VALUATION_REPOSITORY_PORT)
    private readonly repository: AiValuationRepositoryPort,
  ) {
    this.estimateUseCase = new EstimatePropertyValuationUseCase(
      this.valuationEngine,
      this.repository,
    );
    this.historyUseCase = new GetValuationHistoryUseCase(this.repository);
    this.getByIdUseCase = new GetValuationByIdUseCase(this.repository);
  }

  getStatus(): ValuationStatusResponseDto {
    const status = this.valuationEngine.getIntegrationStatus();
    return {
      configured: status.configured,
      providerStatus: status.configured ? 'CONNECTED' : 'UNCONFIGURED',
      providerName: status.providerName,
      endpointConfigured: status.endpointConfigured,
      apiKeyConfigured: status.apiKeyConfigured,
      requiredEnvVars: status.requiredEnvVars,
      expectedEndpoint: status.expectedEndpoint,
      historySupported: this.repository.isAvailable(),
      disclaimer: AI_VALUATION_DISCLAIMER,
    };
  }

  async estimate(
    userId: string,
    dto: EstimateValuationDto,
  ): Promise<ValuationEstimateOutput> {
    if (!userId || !userId.trim()) {
      throw new BadRequestException('Authenticated user ID is required.');
    }

    const input = {
      propertyId: dto.propertyId,
      propertyType: dto.propertyType,
      listingType: dto.listingType,
      city: dto.city,
      location: dto.location,
      areaSqm: dto.areaSqm,
      rooms: dto.rooms,
      bathrooms: dto.bathrooms,
      propertyAgeYears: dto.propertyAgeYears,
      finishingCondition: dto.finishingCondition,
      facilities: dto.facilities ?? [],
      currency: dto.currency,
    };

    try {
      validateValuationInputInvariants(input);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid valuation input.',
      );
    }

    try {
      return await this.estimateUseCase.execute(userId, input);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Valuation request failed.';
      throw new BadGatewayException(
        `Unable to obtain estimate from the configured AI valuation provider: ${message}`,
      );
    }
  }

  async getHistory(
    userId: string,
    query: ValuationHistoryQueryDto,
  ): Promise<ValuationHistoryResponseDto> {
    if (!userId || !userId.trim()) {
      throw new BadRequestException('Authenticated user ID is required.');
    }

    const page = query.page && query.page >= 1 ? query.page : 1;
    const limit =
      query.limit && query.limit >= 1 ? Math.min(query.limit, 50) : 10;

    return this.historyUseCase.execute(userId, { page, limit });
  }

  async getById(userId: string, id: string): Promise<ValuationRecord> {
    if (!userId || !userId.trim()) {
      throw new BadRequestException('Authenticated user ID is required.');
    }
    if (!id || !id.trim()) {
      throw new BadRequestException('Valuation ID is required.');
    }
    if (!this.repository.isAvailable()) {
      throw new ServiceUnavailableException(
        'Valuation history persistence is not initialized yet.',
      );
    }

    const record = await this.getByIdUseCase.execute(id.trim(), userId);
    if (!record) {
      throw new NotFoundException('Valuation record not found.');
    }
    return record;
  }
}
