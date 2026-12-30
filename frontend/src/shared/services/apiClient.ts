/**
 * Shared REST JSON API client skeleton.
 * Reads base URL from VITE_API_BASE_URL (no hardcoded secrets or permanent demo data).
 * TODO: Implement auth header injection, token refresh, and typed error parsing.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}
