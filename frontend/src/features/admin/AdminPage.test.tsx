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

async function submitAdminLogin(totpCode = '123456'): Promise<void> {
  await userEvent.type(screen.getByLabelText('Admin email'), 'admin@stagepass.in');
  await userEvent.type(screen.getByLabelText('Password'), 'AdminPassword@123');
  await userEvent.type(screen.getByLabelText('Authenticator code'), totpCode);
  await userEvent.click(screen.getByRole('button', { name: 'Verify & Unlock Admin' }));
}

describe('AdminPage', () => {
  it('shows a TOTP gate without secrets, demo hints, prefills or sign-up', () => {
    installFetch({});
    renderWithProviders(<AdminPage />, { route: '/admin' });

    expect(screen.getByRole('heading', { name: 'Admin Access Gate' })).toBeInTheDocument();
    expect(screen.getByLabelText('Admin email')).toHaveValue('');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByLabelText('Authenticator code')).toHaveValue('');
    expect(screen.getByText('Admin accounts are created by the platform team.')).toBeInTheDocument();
    expect(screen.queryByText(new RegExp('Demo' + ' secret', 'i'))).not.toBeInTheDocument();
    expect(screen.queryByText(new RegExp('STAGE' + 'PASS-ADMIN', 'i'))).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Sign Up')).not.toBeInTheDocument();
  });

  it('exchanges email, password and TOTP for a cookie session', async () => {
    const fetchMock = installFetch({
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [makeEvent()], count: 1 },
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await submitAdminLogin();

    expect(await screen.findByText('Organiser & Admin Console')).toBeInTheDocument();
    expect(await screen.findByText('Laugh Riot: Stand-up Night')).toBeInTheDocument();
    expect(screen.getByText('Admin session unlocked')).toBeInTheDocument();

    const loginCall = fetchMock.mock.calls.find(([input]) =>
      String(input).endsWith('/api/admin/auth/login'),
    );
    const init = loginCall?.[1] as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'admin@stagepass.in',
      password: 'AdminPassword@123',
      totpCode: '123456',
    });
    expect(init.credentials).toBe('include');
    expect(localStorage.getItem('stage-pass.session')).toBeNull();
    expect(localStorage.getItem('stage-pass.admin')).toContain('admin@stagepass.in');
  });

  it('publishes a new event from an authenticated admin session', async () => {
    const fetchMock = installFetch({
      'GET /admin/events': { events: [], count: 0 },
      'POST /events': makeEvent({ eventCode: 'NEW-1', name: 'New Show' }),
    });

    renderWithProviders(<AdminPage />, { route: '/admin', adminUser: admin });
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

    const publishCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).endsWith('/api/events') &&
        (init as RequestInit | undefined)?.method === 'POST',
    );
    const init = publishCall?.[1] as RequestInit;
    expect(init.credentials).toBe('include');
    expect(new Headers(init.headers).get('X-Requested-With')).toBe('XMLHttpRequest');
  });

  it('reports a generic TOTP failure', async () => {
    installFetch({
      'POST /admin/auth/login': () =>
        jsonResponse(
          {
            error: {
              code: 'UNAUTHENTICATED',
              message: 'Email, password, or verification code is incorrect.',
            },
          },
          401,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await submitAdminLogin('000000');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email, password, or verification code is incorrect.',
    );
  });

  it('keeps the admin session visible when server-side logout fails', async () => {
    installFetch({
      'GET /admin/auth/me': admin,
      'GET /admin/events': { events: [], count: 0 },
      'POST /admin/auth/logout': () =>
        jsonResponse(
          { error: { code: 'INTERNAL_ERROR', message: 'Logout could not be completed.' } },
          500,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin', adminUser: admin });
    await screen.findByText('Add New Event');
    await userEvent.click(screen.getAllByRole('button', { name: 'Lock Session' })[0]);

    expect(await screen.findByRole('alert')).toHaveTextContent('Logout could not be completed.');
    expect(localStorage.getItem('stage-pass.admin')).toContain(admin.email);
  });
});
