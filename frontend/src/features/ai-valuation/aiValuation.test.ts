import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildValuationPayload,
  computePriceRangePercentages,
  validateValuationForm,
} from './utils.ts';

describe('AI Valuation Frontend Utils', () => {
  it('validates required fields and numeric boundaries', () => {
    const errors = validateValuationForm({
      propertyType: 'APARTMENT',
      listingType: 'SALE',
      city: ' ',
      location: '',
      areaSqm: '0',
      rooms: '-1',
      bathrooms: '2.5',
      propertyAgeYears: '300',
      finishingCondition: 'STANDARD',
      facilities: [],
      currency: 'SAR',
    });

    assert.ok(errors.city);
    assert.ok(errors.location);
    assert.ok(errors.areaSqm);
    assert.ok(errors.rooms);
    assert.ok(errors.bathrooms);
    assert.ok(errors.propertyAgeYears);
  });

  it('builds a clean normalized payload from valid values', () => {
    const payload = buildValuationPayload({
      propertyId: ' prop-1 ',
      propertyType: 'VILLA',
      listingType: 'SALE',
      city: ' جدة ',
      location: ' أبحر ',
      areaSqm: '320',
      rooms: '5',
      bathrooms: '4',
      propertyAgeYears: '1',
      finishingCondition: 'ULTRA_LUX',
      facilities: ['pool', 'garden'],
      currency: 'SAR',
    });

    assert.equal(payload.propertyId, 'prop-1');
    assert.equal(payload.city, 'جدة');
    assert.equal(payload.location, 'أبحر');
    assert.equal(payload.areaSqm, 320);
    assert.equal(payload.rooms, 5);
  });

  it('computes clamped range marker percentage', () => {
    assert.equal(computePriceRangePercentages(100, 100, 100).markerPercent, 50);
    assert.equal(computePriceRangePercentages(150, 100, 200).markerPercent, 50);
    assert.equal(computePriceRangePercentages(50, 100, 200).markerPercent, 0);
    assert.equal(computePriceRangePercentages(250, 100, 200).markerPercent, 100);
  });
});
