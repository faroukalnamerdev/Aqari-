export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: string[],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get errors(): string[] {
    return this.details ?? [];
  }
}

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
    let message = `API request failed with status ${response.status}`;
    let details: string[] | undefined;
    try {
      const body = (await response.json()) as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(body.message)) {
        details = body.message;
        message = body.error ?? 'Validation failed';
      } else if (typeof body.message === 'string') {
        message = body.message;
      }
    } catch {
      // Keep the HTTP status fallback when the response is not JSON.
    }
    throw new ApiError(message, response.status, details);
  }

  return (await response.json()) as T;
}

export function buildQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
