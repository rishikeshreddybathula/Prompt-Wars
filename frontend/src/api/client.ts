const API_BASE = import.meta.env.VITE_API_URL || '';

export function resolveImageUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE}${url}`;
}

export interface ApiError {
  error: string;
  message?: string;
  statusCode?: number;
}

export class ApiRequestError extends Error {
  statusCode: number;
  data?: ApiError;

  constructor(message: string, statusCode: number, data?: ApiError) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.data = data;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('reunite_token');
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const data = (await res.json().catch(() => ({}))) as T & ApiError;
    
    if (!res.ok) {
      throw new ApiRequestError(
        data.error || data.message || `Request failed with status ${res.status}`,
        res.status,
        data
      );
    }
    
    return data;
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error;
    }
    
    // Network or other errors
    throw new ApiRequestError(
      error instanceof Error ? error.message : 'Network request failed',
      0
    );
  }
}

// Helper methods for common HTTP methods
export const api = {
  get: <T>(path: string, options?: RequestInit) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: unknown, options?: RequestInit) =>
    apiRequest<T>(path, {
      ...options,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T>(path: string, body?: unknown, options?: RequestInit) =>
    apiRequest<T>(path, {
      ...options,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T>(path: string, body?: unknown, options?: RequestInit) =>
    apiRequest<T>(path, {
      ...options,
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T>(path: string, options?: RequestInit) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
