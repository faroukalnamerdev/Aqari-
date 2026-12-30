import { STORAGE_KEYS } from '../constants';
import type { ApiErrorEnvelope, ApiSuccessEnvelope, AuthTokens } from '../types';

export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly errors?: string[];

  constructor(payload: ApiErrorEnvelope) {
    super(payload.message || `Request failed with status ${payload.statusCode}`);
    this.name = 'ApiError';
    this.statusCode = payload.statusCode;
    this.code = payload.code || 'API_ERROR';
    this.errors = payload.errors;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<AuthTokens | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function getStoredRefreshToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    }
  } catch {
    // Ignore storage errors (private browsing / disabled storage)
  }
}

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function normalizePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

export function buildQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

async function performTokenRefresh(): Promise<AuthTokens | null> {
  const storedRefreshToken = getStoredRefreshToken();
  if (!storedRefreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: storedRefreshToken }),
    });

    if (!response.ok) {
      setAccessToken(null);
      setStoredRefreshToken(null);
      return null;
    }

    const json = (await response.json()) as ApiSuccessEnvelope<AuthTokens>;
    const tokens = json.data;
    setAccessToken(tokens.accessToken);
    setStoredRefreshToken(tokens.refreshToken);
    return tokens;
  } catch {
    return null;
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
  retryOnUnauthorized?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { skipAuth = false, retryOnUnauthorized = true, headers: optionHeaders, ...rest } = options;

  const isFormData = rest.body instanceof FormData;
  const headers = new Headers(optionHeaders);
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!skipAuth && inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${normalizePath(path)}`, {
    ...rest,
    headers,
  });

  if (response.status === 401 && !skipAuth && retryOnUnauthorized) {
    if (!refreshPromise) {
      refreshPromise = performTokenRefresh().finally(() => {
        refreshPromise = null;
      });
    }
    const refreshed = await refreshPromise;
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
    }
    unauthorizedHandler?.();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errorBody =
      parsed && typeof parsed === 'object'
        ? (parsed as Partial<ApiErrorEnvelope>)
        : {};
    throw new ApiError({
      success: false,
      statusCode: errorBody.statusCode ?? response.status,
      code: errorBody.code ?? 'HTTP_ERROR',
      message: errorBody.message ?? `Request failed with status ${response.status}`,
      errors: errorBody.errors,
    });
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    'success' in parsed &&
    (parsed as { success: unknown }).success === true &&
    'data' in parsed
  ) {
    return (parsed as ApiSuccessEnvelope<T>).data;
  }

  return parsed as T;
}
