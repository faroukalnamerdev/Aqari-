/**
 * Feature: favorites-compare — services/
 * Integrates with /api/v1/favorites and the existing /api/v1/properties REST API.
 */
import { apiRequest } from '@shared/services/apiClient';
import type {
  FavoriteActionResponse,
  FavoriteIdsResponse,
  FavoriteRemoveResponse,
  FavoritesListResponse,
  FavoriteStatusResponse,
  PropertySummary,
} from '../types';
import { normalizePropertyResponse } from '../utils';

export { normalizePropertyResponse };

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (typeof window === 'undefined') return headers;
  const token =
    window.localStorage.getItem('access_token') ??
    window.localStorage.getItem('token') ??
    window.sessionStorage.getItem('access_token');
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchMyFavorites(
  page = 1,
  limit = 20,
): Promise<FavoritesListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiRequest<FavoritesListResponse>(`/favorites?${params.toString()}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
}

export async function fetchMyFavoriteIds(): Promise<FavoriteIdsResponse> {
  return apiRequest<FavoriteIdsResponse>('/favorites/ids', {
    method: 'GET',
    headers: getAuthHeaders(),
  });
}

export async function fetchFavoriteStatus(
  propertyId: string,
): Promise<FavoriteStatusResponse> {
  return apiRequest<FavoriteStatusResponse>(
    `/favorites/${encodeURIComponent(propertyId)}/status`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    },
  );
}

export async function addPropertyFavorite(
  propertyId: string,
): Promise<FavoriteActionResponse> {
  return apiRequest<FavoriteActionResponse>(
    `/favorites/${encodeURIComponent(propertyId)}`,
    {
      method: 'POST',
      headers: getAuthHeaders(),
    },
  );
}

export async function removePropertyFavorite(
  propertyId: string,
): Promise<FavoriteRemoveResponse> {
  return apiRequest<FavoriteRemoveResponse>(
    `/favorites/${encodeURIComponent(propertyId)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    },
  );
}

/**
 * Fetches property details from the existing Property API: GET /properties/:id
 */
export async function fetchPropertyById(
  propertyId: string,
): Promise<PropertySummary> {
  const raw = await apiRequest<Record<string, unknown>>(
    `/properties/${encodeURIComponent(propertyId)}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    },
  );
  const payload =
    raw && typeof raw.data === 'object' && raw.data !== null
      ? (raw.data as Record<string, unknown>)
      : raw;
  return normalizePropertyResponse(payload);
}

/**
 * Fetches available properties from the existing Property API: GET /properties
 * Used so users can also pick properties for side-by-side comparison.
 */
export async function fetchAvailableProperties(
  search?: string,
): Promise<PropertySummary[]> {
  const params = new URLSearchParams();
  if (search && search.trim()) {
    params.set('search', search.trim());
  }
  const query = params.toString();
  const raw = await apiRequest<unknown>(
    `/properties${query ? `?${query}` : ''}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    },
  );

  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === 'object' &&
        Array.isArray((raw as { items?: unknown[] }).items)
      ? (raw as { items: unknown[] }).items
      : raw &&
          typeof raw === 'object' &&
          Array.isArray((raw as { data?: unknown[] }).data)
        ? (raw as { data: unknown[] }).data
        : [];

  return list
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map(normalizePropertyResponse)
    .filter((item) => item.id.length > 0);
}
