/**
 * Feature: ai-valuation — services/
 * REST JSON API calls for AI property valuation using the shared apiClient.
 */
import { apiRequest } from '@shared/services/apiClient';
import type {
  EstimateValuationPayload,
  ValuationEstimateResponse,
  ValuationHistoryResponse,
  ValuationStatusResponse,
} from '../types';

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

export async function fetchValuationStatus(): Promise<ValuationStatusResponse> {
  return apiRequest<ValuationStatusResponse>('/ai-valuation/status', {
    method: 'GET',
    headers: getAuthHeaders(),
  });
}

export async function requestPropertyValuation(
  payload: EstimateValuationPayload,
): Promise<ValuationEstimateResponse> {
  return apiRequest<ValuationEstimateResponse>('/ai-valuation/estimate', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
}

export async function fetchValuationHistory(
  page = 1,
  limit = 10,
): Promise<ValuationHistoryResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiRequest<ValuationHistoryResponse>(
    `/ai-valuation/history?${params.toString()}`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    },
  );
}
