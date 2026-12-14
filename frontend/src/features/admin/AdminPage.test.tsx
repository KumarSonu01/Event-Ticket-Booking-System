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

<<<<<<< HEAD
async function unlockAdmin(): Promise<void> {
  await screen.findByLabelText('Admin email');
  await userEvent.type(screen.getByLabelText('Admin email'), 'administrator@example.test');
  await userEvent.type(screen.getByLabelText('Password'), 'VeryLongTestPassword9!');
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
    expect(screen.getByText(/Administrator credentials required/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Authenticator code')).not.toBeInTheDocument();
  });

  it('signs in with email and password only and lists all events', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
=======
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
>>>>>>> origin/main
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
<<<<<<< HEAD
    const body = JSON.parse(String((loginCall?.[1] as RequestInit).body));
    expect(body).toEqual({
      email: 'administrator@example.test',
      password: 'VeryLongTestPassword9!',
=======
    const init = loginCall?.[1] as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'admin@stagepass.in',
      password: 'AdminPassword@123',
      totpCode: '123456',
>>>>>>> origin/main
    });
    expect(init.credentials).toBe('include');
    expect(localStorage.getItem('stage-pass.session')).toBeNull();
    expect(localStorage.getItem('stage-pass.admin')).toContain('admin@stagepass.in');
  });

<<<<<<< HEAD
  it('creates an event through the admin collection endpoint', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
=======
  it('publishes a new event from an authenticated admin session', async () => {
    const fetchMock = installFetch({
>>>>>>> origin/main
      'GET /admin/events': { events: [], count: 0 },
      'POST /admin/events': makeEvent({ eventCode: 'NEW-1', name: 'New Show', status: 'DRAFT' }),
    });

    renderWithProviders(<AdminPage />, { route: '/admin', adminUser: admin });
    await screen.findByText('Add New Event');

    await userEvent.type(screen.getByLabelText('Event code'), 'NEW-1');
    await userEvent.type(screen.getByLabelText('Event title'), 'New Show');
    await userEvent.type(screen.getByLabelText('Venue'), 'Old Town Theatre');
    await userEvent.type(screen.getByLabelText('Date & time'), '2027-02-01T19:30');
    await userEvent.type(screen.getByLabelText('Price (₹)'), '450');
    await userEvent.type(screen.getByLabelText('Initial seats'), '40');
    await userEvent.click(screen.getByRole('button', { name: /Save Event/ }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([input, init]) =>
            String(input).endsWith('/api/admin/events') &&
            (init as RequestInit | undefined)?.method === 'POST',
        ),
      ).toBe(true);
    });
<<<<<<< HEAD
    expect(await screen.findByText(/Event saved as draft/)).toBeInTheDocument();
  });

  it('publishes a draft event from the manage table', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [makeEvent({ status: 'DRAFT' })], count: 1 },
      'PATCH /admin/events/event-1': makeEvent({ status: 'PUBLISHED' }),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();
    await screen.findByText('Laugh Riot: Stand-up Night');
    await userEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText(/now visible on the public site/)).toBeInTheDocument();
    const patchCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).endsWith('/api/admin/events/event-1') &&
        (init as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(JSON.parse(String((patchCall?.[1] as RequestInit).body))).toEqual({
      status: 'PUBLISHED',
    });
  });

  it('deletes an event after confirmation', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [makeEvent()], count: 1 },
      'DELETE /admin/events/event-1': null,
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();
    await screen.findByText('Laugh Riot: Stand-up Night');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Event' }));

    expect(await screen.findByText(/deleted/)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([input, init]) =>
          String(input).endsWith('/api/admin/events/event-1') &&
          (init as RequestInit | undefined)?.method === 'DELETE',
      ),
    ).toBe(true);
  });

  it('filters the table by publication status', async () => {
    installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': {
        events: [
          makeEvent({ eventCode: 'SP-DRAFT', name: 'Draft Show', status: 'DRAFT' }),
          makeEvent({ eventCode: 'SP-LIVE', name: 'Live Show', status: 'PUBLISHED' }),
        ],
        count: 2,
      },
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();
    await screen.findByText('Draft Show');

    await userEvent.selectOptions(screen.getByLabelText('Filter by status'), 'PUBLISHED');

    expect(screen.queryByText('Draft Show')).not.toBeInTheDocument();
    expect(screen.getByText('Live Show')).toBeInTheDocument();
  });

  it('reports a generic admin login failure', async () => {
    installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
=======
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
>>>>>>> origin/main
      'POST /admin/auth/login': () =>
        jsonResponse(
          {
            error: {
              code: 'UNAUTHENTICATED',
<<<<<<< HEAD
              message: 'Email or password is incorrect.',
=======
              message: 'Email, password, or verification code is incorrect.',
>>>>>>> origin/main
            },
          },
          401,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await submitAdminLogin('000000');

    expect(await screen.findByRole('alert')).toHaveTextContent(
<<<<<<< HEAD
      'Email or password is incorrect.',
    );
=======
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
>>>>>>> origin/main
  });
});
