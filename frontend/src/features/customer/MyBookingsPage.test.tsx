import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from './MyBookingsPage';
import {
  customer,
  installFetch,
  makeBooking,
  makeEvent,
  renderWithProviders,
} from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const upcoming = makeBooking();
const past = makeBooking({
  id: 'booking-2',
  reference: 'TKT-7410',
  event: makeEvent({
    id: 'event-2',
    eventCode: 'FC-044',
    name: 'Derby Night Football',
    headliner: 'Jharkhand United vs Steel FC',
    category: 'SPORTS',
    dateTime: '2026-12-05T14:00:00.000Z',
  }),
  tickets: 1,
  totalPriceCents: 50_000,
});

describe('MyBookingsPage', () => {
  it('renders booking stats, passes and the digital QR panel', async () => {
    installFetch({ 'GET /bookings/me': { bookings: [upcoming, past], count: 2 } });

    renderWithProviders(<MyBookingsPage />, { user: customer });

    expect((await screen.findAllByText('Laugh Riot: Stand-up Night')).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Past (1)' }));
    expect(screen.getByText('Derby Night Football')).toBeInTheDocument();
    expect(screen.getByText('Active Tickets')).toBeInTheDocument();
    expect(screen.getByText('Digital Door Pass')).toBeInTheDocument();
    expect(screen.getAllByText('TKT-8842').length).toBeGreaterThan(0);
  });

  it('cancels a booking from the confirmation dialog', async () => {
    const cancelled = {
      ...upcoming,
      status: 'CANCELLED' as const,
      cancelledAt: '2026-12-11T00:00:00.000Z',
    };
    const fetchMock = installFetch({
      'GET /bookings/me': { bookings: [upcoming], count: 1 },
      'POST /bookings/booking-1/cancel': cancelled,
    });

    renderWithProviders(<MyBookingsPage />, { user: customer });

    await screen.findAllByText('Laugh Riot: Stand-up Night');
    await userEvent.click(screen.getByRole('button', { name: /Cancel Booking/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Cancel this booking?');
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/cancel'))).toBe(true);
    });
    expect(await screen.findByText('Booking cancelled.')).toBeInTheDocument();
  });

  it('shows an empty dashboard when there are no bookings', async () => {
    installFetch({ 'GET /bookings/me': { bookings: [], count: 0 } });

    renderWithProviders(<MyBookingsPage />, { user: customer });

    expect(await screen.findByText('No bookings yet.')).toBeInTheDocument();
  });
});
