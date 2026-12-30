/**
 * Domain Layer — Entities & Ports (favorites)
 * Framework-agnostic types and repository/lookup interfaces.
 */

export interface FavoriteRecord {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: Date;
}

/**
 * Lightweight projection read from the existing Property table/API.
 * NOT a duplicate Property model.
 */
export interface PropertySummary {
  id: string;
  title?: string;
  price?: number | null;
  currency?: string | null;
  listingType?: string | null;
  propertyType?: string | null;
  city?: string | null;
  location?: string | null;
  areaSqm?: number | null;
  rooms?: number | null;
  bathrooms?: number | null;
  finishingCondition?: string | null;
  facilities?: string[];
  imageUrl?: string | null;
  status?: string | null;
}

export interface EnrichedFavoriteItem {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
  property: PropertySummary | null;
}

export interface FavoritePaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedFavorites<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FavoritesRepositoryPort {
  isAvailable(): boolean;
  findByUserAndProperty(
    userId: string,
    propertyId: string,
  ): Promise<FavoriteRecord | null>;
  create(userId: string, propertyId: string): Promise<FavoriteRecord>;
  deleteByUserAndProperty(
    userId: string,
    propertyId: string,
  ): Promise<boolean>;
  findAllByUser(
    userId: string,
    pagination: FavoritePaginationOptions,
  ): Promise<PaginatedFavorites<FavoriteRecord>>;
  findAllPropertyIdsByUser(userId: string): Promise<string[]>;
}

export interface PropertyLookupPort {
  isAvailable(): boolean;
  findById(propertyId: string): Promise<PropertySummary | null>;
  findManyByIds(propertyIds: string[]): Promise<PropertySummary[]>;
}

export const FAVORITES_REPOSITORY_PORT = Symbol('FAVORITES_REPOSITORY_PORT');
export const PROPERTY_LOOKUP_PORT = Symbol('PROPERTY_LOOKUP_PORT');
