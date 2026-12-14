import type { ApiErrorBody, ApiFieldDetail } from './types';

const API_URL = import.meta.env.VITE_API_URL;
const SESSION_KEY = 'stage-pass.session';
const ADMIN_SESSION_KEY = 'stage-pass.admin';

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

interface AdminSession {
  user: unknown;
}

/** Reads the stored customer session (if any). */
export function readSession<T>(): { token: string; user: T } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { token: string; user: T };
  } catch {
    return null;
  }
}

/** Persists a customer session. */
export function writeSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/** Clears the stored customer session. */
export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

/** Returns the current bearer token, if one is stored. */
export function getToken(): string | null {
  return readSession<unknown>()?.token ?? null;
}

/**
 * Reads the cached admin identity. Only the public profile is stored: the
 * session itself lives in an httpOnly cookie the script cannot read.
 */
export function readAdminSession<T>(): AdminSession & { user: T } | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AdminSession & { user: T };
  } catch {
    return null;
  }
<<<<<<< HEAD
  if (init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) {
    headers.set('X-Requested-With', 'Stage-Pass');
  }
=======
}
>>>>>>> origin/main

/** Caches the public admin profile for a friendlier first paint. */
export function writeAdminSession(user: unknown): void {
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ user }));
}

/** Clears the cached admin profile. */
export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

/** Parses a response body and raises `ApiError` for non-2xx responses. */
async function send<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
<<<<<<< HEAD
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
=======
    response = await fetch(`${API_URL}${path}`, init);
>>>>>>> origin/main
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

/**
 * Performs a customer JSON request against the Stage Pass API.
 *
 * @throws {ApiError} for any non-2xx response.
 */
export function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return send<T>(path, { ...init, headers });
}

/**
 * Performs an admin JSON request. Admin authentication uses the httpOnly
 * `sp_admin` cookie, so requests include credentials and the anti-CSRF header
 * the API requires for state-changing calls. No bearer token is ever attached.
 */
export function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return send<T>(path, { ...init, headers, credentials: 'include' });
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
