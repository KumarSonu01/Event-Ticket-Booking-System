import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { HomePage } from './HomePage';
import { customer, installFetch, makeEvent, renderWithProviders } from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('HomePage', () => {
  it('renders the hero, recommendations and category links', async () => {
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
          makeEvent({
            id: 'event-3',
            eventCode: 'TC-310',
            name: 'Tech Summit 2027',
            category: 'CONFERENCE',
            seatsAvailable: 0,
          }),
          makeEvent({
            id: 'event-4',
            eventCode: 'TH-205',
            name: 'Shadows of the Banyan',
            category: 'THEATRE',
          }),
        ],
        count: 4,
      },
    });

    renderWithProviders(<HomePage />, { user: customer });

    expect(
      screen.getByRole('heading', { name: 'Your next night out, one tap away.' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Laugh Riot: Stand-up Night')).toBeInTheDocument();
    expect(screen.getByText('Monsoon Beats Live')).toBeInTheDocument();
    expect(screen.getAllByText('Explore Live Categories').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Book Tickets Now/ })).toBeInTheDocument();
  });

  it('falls back to an empty recommendation state', async () => {
    installFetch({ 'GET /events/search': { events: [], count: 0 } });

    renderWithProviders(<HomePage />, { user: customer });

    expect(await screen.findByText('No events yet. Check back soon.')).toBeInTheDocument();
  });
});
