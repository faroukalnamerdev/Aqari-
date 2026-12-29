import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canAddToComparison,
  computeComparisonMetrics,
  normalizePropertyResponse,
} from './utils.ts';
import type { PropertySummary } from './types/index.ts';

describe('Favorites & Property Comparison Utils', () => {
  it('enforces maximum 3 properties and rejects duplicates', () => {
    const selected: PropertySummary[] = [
      { id: 'p1' },
      { id: 'p2' },
    ];
    assert.equal(canAddToComparison(selected, 'p1').allowed, false);
    assert.equal(canAddToComparison(selected, 'p3').allowed, true);
    assert.equal(canAddToComparison([...selected, { id: 'p3' }], 'p4').allowed, false);
  });

  it('computes min price, max area, and union facilities for matching currencies', () => {
    const metrics = computeComparisonMetrics([
      {
        id: 'p1',
        price: 900_000,
        currency: 'SAR',
        areaSqm: 160,
        facilities: ['parking', 'elevator'],
      },
      {
        id: 'p2',
        price: 1_200_000,
        currency: 'SAR',
        areaSqm: 220,
        facilities: ['pool', 'parking'],
      },
    ]);

    assert.equal(metrics.hasMixedCurrencies, false);
    assert.deepEqual(metrics.minPricePropertyIds, ['p1']);
    assert.deepEqual(metrics.maxAreaPropertyIds, ['p2']);
    assert.deepEqual(metrics.allFacilities, ['elevator', 'parking', 'pool']);
  });

  it('detects mixed currencies and suppresses cross-currency price ranking', () => {
    const metrics = computeComparisonMetrics([
      { id: 'p1', price: 100_000, currency: 'USD', areaSqm: 120 },
      { id: 'p2', price: 500_000, currency: 'SAR', areaSqm: 140 },
    ]);

    assert.equal(metrics.hasMixedCurrencies, true);
    assert.deepEqual(metrics.minPricePropertyIds, []);
    assert.deepEqual(metrics.maxAreaPropertyIds, ['p2']);
  });

  it('normalizes backend property API records without inventing missing values', () => {
    const normalized = normalizePropertyResponse({
      id: 'prop-77',
      title: 'شقة مميزة',
      price: '750000',
      currency: 'SAR',
      area: 145,
      bedrooms: 3,
      bathrooms: 2,
      finishing: 'SUPER_LUX',
      images: [{ url: 'https://example.com/img.jpg' }],
    });

    assert.equal(normalized.id, 'prop-77');
    assert.equal(normalized.price, 750000);
    assert.equal(normalized.areaSqm, 145);
    assert.equal(normalized.rooms, 3);
    assert.equal(normalized.finishingCondition, 'SUPER_LUX');
    assert.equal(normalized.imageUrl, 'https://example.com/img.jpg');
    assert.equal(normalized.city, null);
  });
});
