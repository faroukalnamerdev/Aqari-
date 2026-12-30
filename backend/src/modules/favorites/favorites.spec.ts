import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type {
  FavoriteRecord,
  FavoritesRepositoryPort,
  PropertyLookupPort,
  PropertySummary,
} from './domain/entities/index';
import {
  assertOwnership,
  normalizePropertyId,
} from './domain/rules/index';
import {
  AddFavoriteUseCase,
  CheckFavoriteStatusUseCase,
  GetFavoriteIdsUseCase,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
} from './application/use-cases/index';

function createInMemoryFavoritesRepo(): FavoritesRepositoryPort {
  const rows: FavoriteRecord[] = [];
  return {
    isAvailable: () => true,
    async findByUserAndProperty(userId, propertyId) {
      return (
        rows.find((r) => r.userId === userId && r.propertyId === propertyId) ??
        null
      );
    },
    async create(userId, propertyId) {
      const row: FavoriteRecord = {
        id: `fav-${rows.length + 1}`,
        userId,
        propertyId,
        createdAt: new Date('2026-12-30T00:00:00.000Z'),
      };
      rows.push(row);
      return row;
    },
    async deleteByUserAndProperty(userId, propertyId) {
      const index = rows.findIndex(
        (r) => r.userId === userId && r.propertyId === propertyId,
      );
      if (index === -1) return false;
      rows.splice(index, 1);
      return true;
    },
    async findAllByUser(userId, pagination) {
      const mine = rows.filter((r) => r.userId === userId);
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
    async findAllPropertyIdsByUser(userId) {
      return rows.filter((r) => r.userId === userId).map((r) => r.propertyId);
    },
  };
}

function createPropertyLookup(
  available: boolean,
  properties: PropertySummary[] = [],
): PropertyLookupPort {
  return {
    isAvailable: () => available,
    async findById(id) {
      return properties.find((p) => p.id === id) ?? null;
    },
    async findManyByIds(ids) {
      return properties.filter((p) => ids.includes(p.id));
    },
  };
}

describe('Favorites Domain Rules', () => {
  it('validates and normalizes property IDs', () => {
    assert.equal(normalizePropertyId(' prop_123-ab '), 'prop_123-ab');
    assert.throws(() => normalizePropertyId('   '));
    assert.throws(() => normalizePropertyId('bad id!'));
    assert.throws(() => normalizePropertyId('a'.repeat(129)));
  });

  it('enforces ownership assertions', () => {
    assert.doesNotThrow(() => assertOwnership('u1', 'u1'));
    assert.throws(() => assertOwnership('u1', 'u2'));
    assert.throws(() => assertOwnership('', 'u1'));
  });
});

describe('Favorites Use Cases', () => {
  it('adds favorite idempotently and rejects unknown property when lookup is available', async () => {
    const repo = createInMemoryFavoritesRepo();
    const lookup = createPropertyLookup(true, [
      { id: 'prop-1', title: 'شقة حديثة', price: 900000, currency: 'SAR' },
    ]);
    const addUseCase = new AddFavoriteUseCase(repo, lookup);

    const missing = await addUseCase.execute('user-1', 'prop-404');
    assert.equal(missing.propertyNotFound, true);

    const first = await addUseCase.execute('user-1', 'prop-1');
    assert.equal(first.propertyNotFound, undefined);
    assert.equal(first.result.isFavorite, true);
    assert.equal(first.result.alreadyExisted, false);

    const duplicate = await addUseCase.execute('user-1', 'prop-1');
    assert.equal(duplicate.result.alreadyExisted, true);
    assert.equal(duplicate.result.id, first.result.id);
  });

  it('lists enriched favorites when lookup is available and scopes by user', async () => {
    const repo = createInMemoryFavoritesRepo();
    const lookup = createPropertyLookup(true, [
      { id: 'prop-1', title: 'شقة 1', price: 850000, currency: 'SAR' },
      { id: 'prop-2', title: 'فيلا 2', price: 2100000, currency: 'SAR' },
    ]);
    const addUseCase = new AddFavoriteUseCase(repo, lookup);
    await addUseCase.execute('user-1', 'prop-1');
    await addUseCase.execute('user-2', 'prop-2');

    const listUseCase = new GetUserFavoritesUseCase(repo, lookup);
    const list1 = await listUseCase.execute('user-1', { page: 1, limit: 10 });
    assert.equal(list1.total, 1);
    assert.equal(list1.propertyDetailsAvailable, true);
    assert.equal(list1.items[0].property?.title, 'شقة 1');

    const idsUseCase = new GetFavoriteIdsUseCase(repo);
    assert.deepEqual((await idsUseCase.execute('user-1')).propertyIds, ['prop-1']);

    const statusUseCase = new CheckFavoriteStatusUseCase(repo);
    assert.equal((await statusUseCase.execute('user-1', 'prop-1')).isFavorite, true);
    assert.equal((await statusUseCase.execute('user-1', 'prop-2')).isFavorite, false);
  });

  it('removes only the authenticated user favorite', async () => {
    const repo = createInMemoryFavoritesRepo();
    const lookup = createPropertyLookup(false);
    const addUseCase = new AddFavoriteUseCase(repo, lookup);
    const removeUseCase = new RemoveFavoriteUseCase(repo);

    await addUseCase.execute('user-1', 'prop-9');
    await addUseCase.execute('user-2', 'prop-9');

    assert.equal(await removeUseCase.execute('user-1', 'prop-9') !== null, true);
    assert.equal(await removeUseCase.execute('user-1', 'prop-9'), null);

    const statusUseCase = new CheckFavoriteStatusUseCase(repo);
    assert.equal((await statusUseCase.execute('user-2', 'prop-9')).isFavorite, true);
  });
});
