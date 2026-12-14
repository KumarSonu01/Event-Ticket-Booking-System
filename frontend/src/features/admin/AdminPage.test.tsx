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
    const body = JSON.parse(String((loginCall?.[1] as RequestInit).body));
    expect(body).toEqual({
      email: 'administrator@example.test',
      password: 'VeryLongTestPassword9!',
    });
  });

  it('creates an event through the admin collection endpoint', async () => {
    const fetchMock = installFetch({
      'GET /admin/auth/session': jsonResponse(
        { error: { code: 'UNAUTHENTICATED', message: 'No session.' } },
        401,
      ),
      'POST /admin/auth/login': { user: admin },
      'GET /admin/events': { events: [], count: 0 },
      'POST /admin/events': makeEvent({ eventCode: 'NEW-1', name: 'New Show', status: 'DRAFT' }),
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
      'POST /admin/auth/login': () =>
        jsonResponse(
          {
            error: {
              code: 'UNAUTHENTICATED',
              message: 'Email or password is incorrect.',
            },
          },
          401,
        ),
    });

    renderWithProviders(<AdminPage />, { route: '/admin' });
    await unlockAdmin();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email or password is incorrect.',
    );
  });
});
