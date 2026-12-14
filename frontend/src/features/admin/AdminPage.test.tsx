import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminPage } from './AdminPage';
import {
  admin,
  installFetch,
  jsonResponse,
  makeEvent,
  renderWithProviders,
} from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

async function unlockAdmin(): Promise<void> {
  await screen.findByLabelText('Admin email');
  await userEvent.type(screen.getByLabelText('Admin email'), 'administrator@example.test');
  await userEvent.type(screen.getByLabelText('Password'), 'VeryLongTestPassword9!');
  await userEvent.type(screen.getByLabelText('Authenticator code'), '123456');
  await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
}

describe('AdminPage', () => {
  it('shows the locked access gate to anonymous visitors', async () => {
    installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
    });
    renderWithProviders(<AdminPage />, { route: '/admin' });

    expect(await screen.findByRole('heading', { name: 'Admin Access Gate' })).toBeInTheDocument();
    expect(screen.getByText(/TOTP required/)).toBeInTheDocument();
  });

  it('signs in with admin credentials and lists all events', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [makeEvent()], count: 1 },
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();

    expect(await screen.findByText('Organiser & Admin Console')).toBeInTheDocument();
    expect(await screen.findByText('Laugh Riot: Stand-up Night')).toBeInTheDocument();
    expect(screen.getByText('Listed Events')).toBeInTheDocument();

    const loginCall = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
    );
    expect(JSON.parse(String((loginCall?.[1] as RequestInit).body))).toMatchObject({
      email: 'administrator@example.test',
      password: 'VeryLongTestPassword9!',
      totpCode: '123456',
    });
  });

  it('publishes a new event', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [], count: 0 },
      'POST /events': makeEvent({ eventCode: 'NEW-1', name: 'New Show' }),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();
    await screen.findByText('Add New Event');

    await userEvent.type(screen.getByLabelText('Event code'), 'NEW-1');
    await userEvent.type(screen.getByLabelText('Event title'), 'New Show');
    await userEvent.type(screen.getByLabelText('Venue'), 'Old Town Theatre');
    await userEvent.type(screen.getByLabelText('Date & time'), '2027-02-01T19:30');
    await userEvent.type(screen.getByLabelText('Price (₹)'), '450');
    await userEvent.type(screen.getByLabelText('Initial seats'), '40');
    await userEvent.click(screen.getByRole('button', { name: /Publish Event/ }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([input, init]) =>
            String(input).endsWith('/api/events') &&
            (init as RequestInit | undefined)?.method === 'POST',
        ),
      ).toBe(true);
    });
    expect(await screen.findByText('Event published.')).toBeInTheDocument();
  });

  it('archives an event without deleting its records', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [makeEvent()], count: 1 },
      'POST /events/event-1/archive': makeEvent({ archivedAt: '2026-12-13T00:00:00.000Z' }),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();
    await screen.findByText('Laugh Riot: Stand-up Night');
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive Event' }));

    expect(await screen.findByText(/existing bookings are preserved/i)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([input, init]) =>
          String(input).endsWith('/api/events/event-1/archive') &&
          (init as RequestInit | undefined)?.method === 'POST',
      ),
    ).toBe(true);
  });

  it('reports a generic admin login failure', async () => {
    installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': () =>
        jsonResponse(
          {
            error: {
              code: 'UNAUTHENTICATED',
              message: 'Email, password or authenticator code is incorrect.',
            },
          },
          401,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email, password or authenticator code is incorrect.',
    );
  });
});
