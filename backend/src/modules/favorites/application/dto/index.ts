/**
 * Application Layer — DTOs (favorites)
 */
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { EnrichedFavoriteItem } from '../../domain/entities/index';

export class FavoritePropertyParamDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'propertyId may only contain letters, numbers, underscores, and hyphens.',
  })
  propertyId: string;
}

export class FavoritesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export interface FavoritesListResponseDto {
  items: EnrichedFavoriteItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  propertyDetailsAvailable: boolean;
}

export interface FavoriteActionResponseDto {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
  isFavorite: boolean;
  alreadyExisted: boolean;
}

export interface FavoriteRemoveResponseDto {
  propertyId: string;
  isFavorite: false;
  removed: true;
}

export interface FavoriteIdsResponseDto {
  propertyIds: string[];
  total: number;
}

export interface FavoriteStatusResponseDto {
  propertyId: string;
  isFavorite: boolean;
}
