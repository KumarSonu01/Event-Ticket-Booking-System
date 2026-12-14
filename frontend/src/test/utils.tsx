import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../shared/auth';
import type { Booking, Event, User } from '../shared/types';

export const customer: User = {
  id: 'user-1',
  name: 'Aarav Sharma',
  email: 'aarav.sharma@stagepass.in',
  role: 'CUSTOMER',
  age: 26,
  avatarDataUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const admin: User = {
  ...customer,
  id: 'admin-1',
  name: 'Fixture Administrator',
  email: 'administrator@example.test',
  role: 'ADMIN',
};

/** Builds an event fixture with sensible defaults. */
export function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'event-1',
    eventCode: 'SP-100',
    name: 'Laugh Riot: Stand-up Night',
    headliner: 'Arjun Mehta',
    venue: 'Old Town Theatre',
    description: 'A sample event description.',
    category: 'COMEDY',
    layout: 'SEATED',
    dateTime: '2026-12-19T14:00:00.000Z',
    priceCents: 45_000,
    seatsAvailable: 41,
    imageDataUrl: null,
    status: 'PUBLISHED',
    archivedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Builds a booking fixture with an embedded event. */
export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = makeEvent();
  return {
    id: 'booking-1',
    reference: 'TKT-8842',
    userId: customer.id,
    eventId: event.id,
    tickets: 2,
    totalPriceCents: 90_000,
    bookedAt: '2026-12-10T00:00:00.000Z',
    status: 'CONFIRMED',
    cancelledAt: null,
    event,
    ...overrides,
  };
}

/** Wraps a component with router, React Query and auth providers. */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', user, adminUser }: { route?: string; user?: User; adminUser?: User } = {},
): RenderResult {
  localStorage.clear();
  if (user) {
    localStorage.setItem('stage-pass.session', JSON.stringify({ token: 'test-token', user }));
  }
  if (adminUser) {
    localStorage.setItem('stage-pass.admin', JSON.stringify({ user: adminUser }));
  }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Creates a JSON `Response` for fetch mocks. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Installs a fetch mock routed by `${method} ${pathname}`. */
export function installFetch(
  routes: Record<string, unknown | ((init: RequestInit) => unknown)>,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const key = `${init.method ?? 'GET'} ${url.pathname.replace('/api', '')}`;
    const route = routes[key];
    if (route === undefined) {
      return jsonResponse({ error: { code: 'NOT_FOUND', message: `No mock for ${key}` } }, 404);
    }
    if (route instanceof Response) return route;
    const value = typeof route === 'function' ? route(init) : route;
    if (value instanceof Response) return value;
    return jsonResponse(value);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
