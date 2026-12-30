import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  FAVORITES_REPOSITORY_PORT,
  PROPERTY_LOOKUP_PORT,
  type FavoritesRepositoryPort,
  type PropertyLookupPort,
} from '../domain/entities/index';
import type {
  FavoriteActionResponseDto,
  FavoriteIdsResponseDto,
  FavoriteRemoveResponseDto,
  FavoritesListResponseDto,
  FavoritesQueryDto,
  FavoriteStatusResponseDto,
} from './dto/index';
import {
  AddFavoriteUseCase,
  CheckFavoriteStatusUseCase,
  GetFavoriteIdsUseCase,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
} from './use-cases/index';

/**
 * Application Layer (favorites)
 * Handles user-scoped property favorites with strict ownership enforcement.
 */
@Injectable()
export class FavoritesService {
  private readonly addUseCase: AddFavoriteUseCase;
  private readonly removeUseCase: RemoveFavoriteUseCase;
  private readonly listUseCase: GetUserFavoritesUseCase;
  private readonly idsUseCase: GetFavoriteIdsUseCase;
  private readonly statusUseCase: CheckFavoriteStatusUseCase;

  constructor(
    @Inject(FAVORITES_REPOSITORY_PORT)
    private readonly favoritesRepo: FavoritesRepositoryPort,
    @Inject(PROPERTY_LOOKUP_PORT)
    private readonly propertyLookup: PropertyLookupPort,
  ) {
    this.addUseCase = new AddFavoriteUseCase(
      this.favoritesRepo,
      this.propertyLookup,
    );
    this.removeUseCase = new RemoveFavoriteUseCase(this.favoritesRepo);
    this.listUseCase = new GetUserFavoritesUseCase(
      this.favoritesRepo,
      this.propertyLookup,
    );
    this.idsUseCase = new GetFavoriteIdsUseCase(this.favoritesRepo);
    this.statusUseCase = new CheckFavoriteStatusUseCase(this.favoritesRepo);
  }

  private ensureStorageAvailable(): void {
    if (!this.favoritesRepo.isAvailable()) {
      throw new ServiceUnavailableException(
        'Favorites persistence is unavailable until Prisma client generation and database migrations are completed.',
      );
    }
  }

  async addFavorite(
    userId: string,
    propertyId: string,
  ): Promise<FavoriteActionResponseDto> {
    this.ensureStorageAvailable();
    try {
      const outcome = await this.addUseCase.execute(userId, propertyId);
      if (outcome.propertyNotFound) {
        throw new NotFoundException(`Property '${propertyId}' was not found.`);
      }
      return outcome.result;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Unable to add favorite.',
      );
    }
  }

  async removeFavorite(
    userId: string,
    propertyId: string,
  ): Promise<FavoriteRemoveResponseDto> {
    this.ensureStorageAvailable();
    let result: FavoriteRemoveResponseDto | null;
    try {
      result = await this.removeUseCase.execute(userId, propertyId);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid property ID.',
      );
    }
    if (!result) {
      throw new NotFoundException(
        `Property '${propertyId}' is not in the user's favorites.`,
      );
    }
    return result;
  }

  async getUserFavorites(
    userId: string,
    query: FavoritesQueryDto,
  ): Promise<FavoritesListResponseDto> {
    this.ensureStorageAvailable();
    const page = query.page && query.page >= 1 ? query.page : 1;
    const limit =
      query.limit && query.limit >= 1 ? Math.min(query.limit, 100) : 20;

    return this.listUseCase.execute(userId, { page, limit });
  }

  async getFavoriteIds(userId: string): Promise<FavoriteIdsResponseDto> {
    this.ensureStorageAvailable();
    return this.idsUseCase.execute(userId);
  }

  async getFavoriteStatus(
    userId: string,
    propertyId: string,
  ): Promise<FavoriteStatusResponseDto> {
    this.ensureStorageAvailable();
    try {
      return await this.statusUseCase.execute(userId, propertyId);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid property ID.',
      );
    }
  }
}
