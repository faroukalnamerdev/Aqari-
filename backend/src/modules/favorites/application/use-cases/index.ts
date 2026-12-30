/**
 * Application Layer — Use Cases (favorites)
 */
import type {
  EnrichedFavoriteItem,
  FavoritePaginationOptions,
  FavoritesRepositoryPort,
  PropertyLookupPort,
  PropertySummary,
} from '../../domain/entities/index';
import { normalizePropertyId } from '../../domain/rules/index';
import type {
  FavoriteActionResponseDto,
  FavoriteIdsResponseDto,
  FavoriteRemoveResponseDto,
  FavoritesListResponseDto,
  FavoriteStatusResponseDto,
} from '../dto/index';

export class AddFavoriteUseCase {
  private readonly favoritesRepo: FavoritesRepositoryPort;
  private readonly propertyLookup: PropertyLookupPort;

  constructor(
    favoritesRepo: FavoritesRepositoryPort,
    propertyLookup: PropertyLookupPort,
  ) {
    this.favoritesRepo = favoritesRepo;
    this.propertyLookup = propertyLookup;
  }

  async execute(
    userId: string,
    rawPropertyId: string,
  ): Promise<{ result: FavoriteActionResponseDto; propertyNotFound?: boolean }> {
    const propertyId = normalizePropertyId(rawPropertyId);

    const existing = await this.favoritesRepo.findByUserAndProperty(
      userId,
      propertyId,
    );
    if (existing) {
      return {
        result: {
          id: existing.id,
          userId: existing.userId,
          propertyId: existing.propertyId,
          createdAt: existing.createdAt.toISOString(),
          isFavorite: true,
          alreadyExisted: true,
        },
      };
    }

    if (this.propertyLookup.isAvailable()) {
      const property = await this.propertyLookup.findById(propertyId);
      if (!property) {
        return {
          result: {
            id: '',
            userId,
            propertyId,
            createdAt: '',
            isFavorite: false,
            alreadyExisted: false,
          },
          propertyNotFound: true,
        };
      }
    }

    const created = await this.favoritesRepo.create(userId, propertyId);
    return {
      result: {
        id: created.id,
        userId: created.userId,
        propertyId: created.propertyId,
        createdAt: created.createdAt.toISOString(),
        isFavorite: true,
        alreadyExisted: false,
      },
    };
  }
}

export class RemoveFavoriteUseCase {
  private readonly favoritesRepo: FavoritesRepositoryPort;

  constructor(favoritesRepo: FavoritesRepositoryPort) {
    this.favoritesRepo = favoritesRepo;
  }

  async execute(
    userId: string,
    rawPropertyId: string,
  ): Promise<FavoriteRemoveResponseDto | null> {
    const propertyId = normalizePropertyId(rawPropertyId);
    const deleted = await this.favoritesRepo.deleteByUserAndProperty(
      userId,
      propertyId,
    );
    if (!deleted) {
      return null;
    }
    return {
      propertyId,
      isFavorite: false,
      removed: true,
    };
  }
}

export class GetUserFavoritesUseCase {
  private readonly favoritesRepo: FavoritesRepositoryPort;
  private readonly propertyLookup: PropertyLookupPort;

  constructor(
    favoritesRepo: FavoritesRepositoryPort,
    propertyLookup: PropertyLookupPort,
  ) {
    this.favoritesRepo = favoritesRepo;
    this.propertyLookup = propertyLookup;
  }

  async execute(
    userId: string,
    pagination: FavoritePaginationOptions,
  ): Promise<FavoritesListResponseDto> {
    const pageResult = await this.favoritesRepo.findAllByUser(
      userId,
      pagination,
    );

    const propertyDetailsAvailable = this.propertyLookup.isAvailable();
    let propertyMap = new Map<string, PropertySummary>();

    if (propertyDetailsAvailable && pageResult.items.length > 0) {
      const ids = pageResult.items.map((item) => item.propertyId);
      const summaries = await this.propertyLookup.findManyByIds(ids);
      propertyMap = new Map(summaries.map((p) => [p.id, p]));
    }

    const items: EnrichedFavoriteItem[] = pageResult.items.map((fav) => ({
      id: fav.id,
      userId: fav.userId,
      propertyId: fav.propertyId,
      createdAt: fav.createdAt.toISOString(),
      property: propertyMap.get(fav.propertyId) ?? null,
    }));

    return {
      items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      totalPages: pageResult.totalPages,
      propertyDetailsAvailable,
    };
  }
}

export class GetFavoriteIdsUseCase {
  private readonly favoritesRepo: FavoritesRepositoryPort;

  constructor(favoritesRepo: FavoritesRepositoryPort) {
    this.favoritesRepo = favoritesRepo;
  }

  async execute(userId: string): Promise<FavoriteIdsResponseDto> {
    const propertyIds = await this.favoritesRepo.findAllPropertyIdsByUser(userId);
    return {
      propertyIds,
      total: propertyIds.length,
    };
  }
}

export class CheckFavoriteStatusUseCase {
  private readonly favoritesRepo: FavoritesRepositoryPort;

  constructor(favoritesRepo: FavoritesRepositoryPort) {
    this.favoritesRepo = favoritesRepo;
  }

  async execute(
    userId: string,
    rawPropertyId: string,
  ): Promise<FavoriteStatusResponseDto> {
    const propertyId = normalizePropertyId(rawPropertyId);
    const existing = await this.favoritesRepo.findByUserAndProperty(
      userId,
      propertyId,
    );
    return {
      propertyId,
      isFavorite: Boolean(existing),
    };
  }
}
