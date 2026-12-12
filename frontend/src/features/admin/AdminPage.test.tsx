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
  await userEvent.type(screen.getByLabelText('Admin email'), 'admin@stagepass.in');
  await userEvent.type(screen.getByLabelText('Password'), 'Admin@12345');
  await userEvent.type(screen.getByLabelText('Secret admin code'), 'STAGEPASS-ADMIN-2026');
  await userEvent.click(screen.getByRole('button', { name: 'Verify & Unlock Admin' }));
}

describe('AdminPage', () => {
  it('shows the locked access gate to anonymous visitors', () => {
    installFetch({});
    renderWithProviders(<AdminPage />, { route: '/admin' });

    expect(screen.getByRole('heading', { name: 'Admin Access Gate' })).toBeInTheDocument();
    expect(screen.getByText(/Secret code required/)).toBeInTheDocument();
  });

  it('unlocks with the access code and lists all events', async () => {
    const fetchMock = installFetch({
      'POST /auth/login': { token: 'admin-token', user: admin },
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
      email: 'admin@stagepass.in',
      password: 'Admin@12345',
      accessCode: 'STAGEPASS-ADMIN-2026',
    });
  });

  it('publishes a new event', async () => {
    const fetchMock = installFetch({
      'POST /auth/login': { token: 'admin-token', user: admin },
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

  it('reports an admin access-code failure', async () => {
    installFetch({
      'POST /auth/login': () =>
        jsonResponse(
          { error: { code: 'UNAUTHENTICATED', message: 'Admin access code is incorrect.' } },
          401,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();

    expect(await screen.findByRole('alert')).toHaveTextContent('Admin access code is incorrect.');
  });
});
