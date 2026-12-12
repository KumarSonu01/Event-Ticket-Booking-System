import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsPage } from './EventsPage';
import { installFetch, makeEvent, renderWithProviders, customer } from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('EventsPage', () => {
  it('lists events from the search endpoint and shows the count', async () => {
    installFetch({
      'GET /events/search': {
        events: [
          makeEvent(),
          makeEvent({
            id: 'event-2',
            eventCode: 'MB-201',
            name: 'Monsoon Beats Live',
            layout: 'STANDING',
            category: 'CONCERT',
          }),
        ],
        count: 2,
      },
    });

    renderWithProviders(<EventsPage />, { route: '/events', user: customer });

    expect(await screen.findByText('Laugh Riot: Stand-up Night')).toBeInTheDocument();
    expect(screen.getByText('Monsoon Beats Live')).toBeInTheDocument();
    expect(screen.getByText('Showing 2 events')).toBeInTheDocument();
  });

  it('requests the category from the URL and filters by layout', async () => {
    const fetchMock = installFetch({
      'GET /events/search': { events: [makeEvent()], count: 1 },
    });

    renderWithProviders(<EventsPage />, { route: '/events?category=COMEDY', user: customer });

    await screen.findByText('Laugh Riot: Stand-up Night');
    expect(String(fetchMock.mock.calls[0][0])).toContain('category=COMEDY');

    await userEvent.click(screen.getByRole('button', { name: 'Standing' }));
    await waitFor(() => {
      expect(screen.getByText('No events match these filters yet.')).toBeInTheDocument();
    });
  });

  it('shows an empty state when the search returns nothing', async () => {
    installFetch({ 'GET /events/search': { events: [], count: 0 } });

    renderWithProviders(<EventsPage />, { route: '/events?name=nothing', user: customer });

    expect(
      await screen.findByText('No events match these filters yet.'),
    ).toBeInTheDocument();
  });
});
