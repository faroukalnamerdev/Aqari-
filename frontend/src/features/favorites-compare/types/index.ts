/**
 * Feature: favorites-compare — types/
 */

export const MAX_COMPARE_PROPERTIES = 3;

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

export interface FavoriteItem {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
  property: PropertySummary | null;
}

export interface FavoritesListResponse {
  items: FavoriteItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  propertyDetailsAvailable: boolean;
}

export interface FavoriteActionResponse {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
  isFavorite: boolean;
  alreadyExisted: boolean;
}

export interface FavoriteRemoveResponse {
  propertyId: string;
  isFavorite: false;
  removed: true;
}

export interface FavoriteIdsResponse {
  propertyIds: string[];
  total: number;
}

export interface FavoriteStatusResponse {
  propertyId: string;
  isFavorite: boolean;
}

export interface ComparisonMetrics {
  hasMixedCurrencies: boolean;
  currencies: string[];
  minPricePropertyIds: string[];
  maxAreaPropertyIds: string[];
  allFacilities: string[];
}
