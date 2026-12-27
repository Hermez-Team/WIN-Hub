import type { ApiErrorPayload } from '../types/models';

export const TOKEN_KEY = 'winhub_jwt_token';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearAuthSession(): void {
  setAuthToken(null);
}

export function buildApiError(
  status: number,
  error: string,
  message: string,
  path: string,
): ApiErrorPayload {
  return {
    timestamp: new Date().toISOString(),
    status,
    error,
    message,
    path,
  };
}

/**
 * Spring Boot REST API HTTP client.
 * - Attaches Authorization: Bearer <JWT> when a token is present
 * - Parses Spring Boot standard error JSON payloads
 * - Handles 204 No Content and empty response bodies safely
 * - Clears session and redirects to /auth on 401 Unauthorized
 * - Surfaces clear 403 Forbidden errors without dropping the active session
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw buildApiError(
      0,
      'Network Error',
      'Unable to reach the server. Please verify the API is running and CORS is enabled.',
      path,
    );
  }

  if (response.status === 401) {
    clearAuthSession();
    if (
      token &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/auth')
    ) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/auth?redirect=${next}`);
    }
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorPayload | null;
    if (response.status === 403) {
      throw (
        body ??
        buildApiError(
          403,
          'Forbidden',
          'You do not have permission to perform this action.',
          path,
        )
      );
    }
    throw (
      body ??
      buildApiError(
        response.status,
        response.statusText || 'Error',
        'Unexpected server error',
        path,
      )
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
