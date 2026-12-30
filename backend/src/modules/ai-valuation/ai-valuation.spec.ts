import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_VALUATION_DISCLAIMER,
  type AiValuationRepositoryPort,
  type CreateValuationRecordInput,
  type ValuationEnginePort,
  type ValuationEngineResult,
  type ValuationInput,
  type ValuationRecord,
} from './domain/entities/index';
import {
  deriveConfidenceLabel,
  normalizeFacilities,
  validateEngineResultInvariants,
  validateValuationInputInvariants,
} from './domain/rules/index';
import {
  EstimatePropertyValuationUseCase,
  GetValuationByIdUseCase,
  GetValuationHistoryUseCase,
} from './application/use-cases/index';

function sampleInput(overrides: Partial<ValuationInput> = {}): ValuationInput {
  return {
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    city: 'الرياض',
    location: 'حي الياسمين',
    areaSqm: 180,
    rooms: 3,
    bathrooms: 2,
    propertyAgeYears: 2,
    finishingCondition: 'SUPER_LUX',
    facilities: ['parking', 'Parking', ' elevator '],
    currency: 'SAR',
    ...overrides,
  };
}

function createInMemoryRepo(available = true): {
  repo: AiValuationRepositoryPort;
  records: ValuationRecord[];
} {
  const records: ValuationRecord[] = [];
  const repo: AiValuationRepositoryPort = {
    isAvailable: () => available,
    async create(data: CreateValuationRecordInput): Promise<ValuationRecord> {
      const record: ValuationRecord = {
        ...data,
        id: `val-${records.length + 1}`,
        createdAt: new Date('2026-12-30T00:00:00.000Z'),
      };
      records.push(record);
      return record;
    },
    async findByUser(userId, pagination) {
      const mine = records.filter((r) => r.userId === userId);
      const skip = (pagination.page - 1) * pagination.limit;
      const items = mine.slice(skip, skip + pagination.limit);
      return {
        items,
        total: mine.length,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: mine.length === 0 ? 0 : Math.ceil(mine.length / pagination.limit),
      };
    },
    async findByIdForUser(id, userId) {
      return records.find((r) => r.id === id && r.userId === userId) ?? null;
    },
  };
  return { repo, records };
}

function createMockEngine(
  configured: boolean,
  result?: ValuationEngineResult,
): ValuationEnginePort {
  return {
    isConfigured: () => configured,
    getIntegrationStatus: () => ({
      configured,
      providerName: configured ? 'test-valuation-provider' : null,
      endpointConfigured: configured,
      apiKeyConfigured: configured,
      requiredEnvVars: ['AI_SERVICE_BASE_URL', 'AI_SERVICE_API_KEY'],
      expectedEndpoint: 'POST /v1/valuations/estimate',
    }),
    async estimateProperty(): Promise<ValuationEngineResult> {
      if (!configured || !result) {
        throw new Error('Engine is not configured');
      }
      return result;
    },
  };
}

describe('AI Valuation Domain Rules', () => {
  it('derives confidence labels accurately and handles invalid bounds', () => {
    assert.equal(deriveConfidenceLabel(null), null);
    assert.equal(deriveConfidenceLabel(undefined), null);
    assert.equal(deriveConfidenceLabel(-1), null);
    assert.equal(deriveConfidenceLabel(101), null);
    assert.equal(deriveConfidenceLabel(35), 'low');
    assert.equal(deriveConfidenceLabel(50), 'medium');
    assert.equal(deriveConfidenceLabel(74.9), 'medium');
    assert.equal(deriveConfidenceLabel(75), 'high');
    assert.equal(deriveConfidenceLabel(100), 'high');
  });

  it('normalizes and deduplicates facilities case-insensitively', () => {
    assert.deepEqual(
      normalizeFacilities(['  parking ', 'Parking', '', 'elevator', 'ELEVATOR']),
      ['parking', 'elevator'],
    );
  });

  it('rejects invalid valuation input invariants', () => {
    assert.throws(() => validateValuationInputInvariants(sampleInput({ areaSqm: 0 })));
    assert.throws(() => validateValuationInputInvariants(sampleInput({ rooms: -1 })));
    assert.throws(() => validateValuationInputInvariants(sampleInput({ bathrooms: 1.5 })));
    assert.throws(() =>
      validateValuationInputInvariants(sampleInput({ propertyAgeYears: -3 })),
    );
    assert.throws(() => validateValuationInputInvariants(sampleInput({ city: '   ' })));
  });

  it('rejects invalid engine price ranges or confidence scores', () => {
    assert.throws(() =>
      validateEngineResultInvariants({
        estimatedPrice: 1000,
        minEstimatedPrice: 1200,
        maxEstimatedPrice: 900,
        currency: 'SAR',
        confidenceScore: 80,
        confidenceLabel: 'high',
        factors: [],
        marketComparison: [],
        providerName: null,
        modelVersion: null,
      }),
    );
    assert.throws(() =>
      validateEngineResultInvariants({
        estimatedPrice: 1000,
        minEstimatedPrice: 900,
        maxEstimatedPrice: 1100,
        currency: 'SAR',
        confidenceScore: 150,
        confidenceLabel: null,
        factors: [],
        marketComparison: [],
        providerName: null,
        modelVersion: null,
      }),
    );
  });
});

describe('AI Valuation Use Cases', () => {
  it('returns honest unconfigured response without fabricating market data', async () => {
    const { repo, records } = createInMemoryRepo(true);
    const useCase = new EstimatePropertyValuationUseCase(
      createMockEngine(false),
      repo,
    );

    const output = await useCase.execute('user-1', sampleInput());
    assert.equal(output.providerStatus, 'UNCONFIGURED');
    assert.equal(output.isEstimate, true);
    assert.equal(output.estimatedPrice, null);
    assert.equal(output.minEstimatedPrice, null);
    assert.equal(output.maxEstimatedPrice, null);
    assert.equal(output.confidenceScore, null);
    assert.deepEqual(output.factors, []);
    assert.deepEqual(output.marketComparison, []);
    assert.equal(output.disclaimer, AI_VALUATION_DISCLAIMER);
    assert.ok(output.missingIntegration);
    assert.equal(output.persisted, true);
    assert.equal(records.length, 1);
    assert.deepEqual(output.input.facilities, ['parking', 'elevator']);
  });

  it('returns engine estimate, derived confidence label, and persists record when configured', async () => {
    const { repo, records } = createInMemoryRepo(true);
    const engine = createMockEngine(true, {
      estimatedPrice: 1_200_000,
      minEstimatedPrice: 1_100_000,
      maxEstimatedPrice: 1_300_000,
      currency: 'SAR',
      confidenceScore: 82,
      confidenceLabel: null,
      factors: [{ name: 'الموقع', impact: 'positive', weight: 30 }],
      marketComparison: [
        { label: 'شقة مماثلة في الحي', price: 1_180_000, currency: 'SAR' },
      ],
      providerName: 'test-valuation-provider',
      modelVersion: '1.0.0',
    });
    const useCase = new EstimatePropertyValuationUseCase(engine, repo);

    const output = await useCase.execute('user-1', sampleInput());
    assert.equal(output.providerStatus, 'CONNECTED');
    assert.equal(output.estimatedPrice, 1_200_000);
    assert.equal(output.minEstimatedPrice, 1_100_000);
    assert.equal(output.maxEstimatedPrice, 1_300_000);
    assert.equal(output.confidenceLabel, 'high');
    assert.equal(output.disclaimer, AI_VALUATION_DISCLAIMER);
    assert.equal(records.length, 1);
  });

  it('reports history unavailable when repository is not initialized', async () => {
    const { repo } = createInMemoryRepo(false);
    const historyUseCase = new GetValuationHistoryUseCase(repo);
    const result = await historyUseCase.execute('user-1', { page: 1, limit: 10 });
    assert.equal(result.supported, false);
    assert.deepEqual(result.items, []);
    assert.equal(result.disclaimer, AI_VALUATION_DISCLAIMER);
  });

  it('scopes history and single-record lookups strictly to the authenticated user', async () => {
    const { repo } = createInMemoryRepo(true);
    const estimateUseCase = new EstimatePropertyValuationUseCase(
      createMockEngine(false),
      repo,
    );
    const r1 = await estimateUseCase.execute('user-a', sampleInput());
    await estimateUseCase.execute('user-b', sampleInput());

    const historyUseCase = new GetValuationHistoryUseCase(repo);
    const historyA = await historyUseCase.execute('user-a', { page: 1, limit: 10 });
    assert.equal(historyA.supported, true);
    assert.equal(historyA.total, 1);
    assert.equal(historyA.items[0].userId, 'user-a');

    const getByIdUseCase = new GetValuationByIdUseCase(repo);
    assert.ok(r1.id);
    assert.ok(await getByIdUseCase.execute(r1.id, 'user-a'));
    assert.equal(await getByIdUseCase.execute(r1.id, 'user-b'), null);
  });
});
