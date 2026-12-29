import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { FavoritesService } from '../application/favorites.service';
import {
  FavoritePropertyParamDto,
  FavoritesQueryDto,
  type FavoriteActionResponseDto,
  type FavoriteIdsResponseDto,
  type FavoriteRemoveResponseDto,
  type FavoritesListResponseDto,
  type FavoriteStatusResponseDto,
} from '../application/dto/index';

interface AuthenticatedRequest {
  user?: {
    id?: string;
    sub?: string;
    role?: string;
  };
}

function extractUserId(req: AuthenticatedRequest): string {
  const userId = req.user?.id ?? req.user?.sub;
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    throw new UnauthorizedException('Authenticated user identity is missing.');
  }
  return userId.trim();
}

/**
 * Presentation Layer (favorites)
 * REST endpoints under /api/v1/favorites strictly restricted to the authenticated user.
 */
@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  /**
   * GET /api/v1/favorites
   * Lists the current authenticated user's saved favorite properties.
   */
  @Get()
  getMyFavorites(
    @Req() req: AuthenticatedRequest,
    @Query() query: FavoritesQueryDto,
  ): Promise<FavoritesListResponseDto> {
    const userId = extractUserId(req);
    return this.favoritesService.getUserFavorites(userId, query);
  }

  /**
   * GET /api/v1/favorites/ids
   * Returns only favorited property IDs for fast UI state synchronization.
   */
  @Get('ids')
  getMyFavoriteIds(
    @Req() req: AuthenticatedRequest,
  ): Promise<FavoriteIdsResponseDto> {
    const userId = extractUserId(req);
    return this.favoritesService.getFavoriteIds(userId);
  }

  /**
   * GET /api/v1/favorites/:propertyId/status
   * Checks whether a specific property is favorited by the current user.
   */
  @Get(':propertyId/status')
  getFavoriteStatus(
    @Req() req: AuthenticatedRequest,
    @Param() params: FavoritePropertyParamDto,
  ): Promise<FavoriteStatusResponseDto> {
    const userId = extractUserId(req);
    return this.favoritesService.getFavoriteStatus(userId, params.propertyId);
  }

  /**
   * POST /api/v1/favorites/:propertyId
   * Adds a property to the authenticated user's favorites (idempotent).
   */
  @Post(':propertyId')
  @HttpCode(HttpStatus.CREATED)
  addFavorite(
    @Req() req: AuthenticatedRequest,
    @Param() params: FavoritePropertyParamDto,
  ): Promise<FavoriteActionResponseDto> {
    const userId = extractUserId(req);
    return this.favoritesService.addFavorite(userId, params.propertyId);
  }

  /**
   * DELETE /api/v1/favorites/:propertyId
   * Removes a property from the authenticated user's favorites.
   */
  @Delete(':propertyId')
  @HttpCode(HttpStatus.OK)
  removeFavorite(
    @Req() req: AuthenticatedRequest,
    @Param() params: FavoritePropertyParamDto,
  ): Promise<FavoriteRemoveResponseDto> {
    const userId = extractUserId(req);
    return this.favoritesService.removeFavorite(userId, params.propertyId);
  }
}
