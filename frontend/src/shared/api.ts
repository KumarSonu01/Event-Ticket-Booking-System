import type { ApiErrorBody, ApiFieldDetail } from './types';

const API_URL = import.meta.env.VITE_API_URL;
const SESSION_KEY = 'stage-pass.session';

if (!API_URL) {
  throw new Error('VITE_API_URL must be configured for the frontend.');
}

/** Error thrown by the API client, preserving the server error code. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: ApiFieldDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface Session {
  token: string;
  user: unknown;
}

/** Reads the stored session (if any). */
export function readSession<T>(): { token: string; user: T } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { token: string; user: T };
  } catch {
    return null;
  }
}

/** Persists a session. */
export function writeSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/** Clears the stored session. */
export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

/** Returns the current bearer token, if one is stored. */
export function getToken(): string | null {
  return readSession<unknown>()?.token ?? null;
}

/**
 * Performs a JSON request against the Stage Pass API.
 *
 * @throws {ApiError} for any non-2xx response.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) {
    headers.set('X-Requested-With', 'Stage-Pass');
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the Stage Pass API.');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : undefined;

  if (!response.ok) {
    const body = payload as ApiErrorBody | undefined;
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'UNKNOWN_ERROR',
      body?.error?.message ?? 'Something went wrong.',
      body?.error?.details ?? [],
    );
  }

  return payload as T;
}

/** Builds a query string from defined, non-empty values. */
export function toQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}
