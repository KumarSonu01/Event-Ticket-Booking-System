import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { BookPage } from './BookPage';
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

describe('BookPage', () => {
  it('books the selected number of tickets and shows the reference', async () => {
    const fetchMock = installFetch({
      'GET /events/event-1': makeEvent(),
      'POST /events/event-1/book': makeBooking({ reference: 'TKT-8842' }),
    });

    renderWithProviders(
      <Routes>
        <Route path="/book/:eventId" element={<BookPage />} />
      </Routes>,
      { route: '/book/event-1', user: customer },
    );

    expect(await screen.findByRole('heading', { name: 'Select Your Seats' })).toBeInTheDocument();
    expect(screen.getByText('Booking Summary')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add ticket' }));
    await userEvent.click(screen.getByRole('button', { name: /Confirm Booking/ }));

    expect(await screen.findByText('Booking Confirmed!')).toBeInTheDocument();
    expect(screen.getByText('TKT-8842')).toBeInTheDocument();

    const bookCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input).includes('/book') && (init as RequestInit | undefined)?.method === 'POST',
    );
    expect(JSON.parse(String((bookCall?.[1] as RequestInit).body))).toEqual({ tickets: 2 });
  });

  it('shows the standing pass section for standing events', async () => {
    installFetch({
      'GET /events/event-1': makeEvent({ layout: 'STANDING', category: 'CONCERT' }),
      'POST /events/event-1/book': makeBooking(),
    });

    renderWithProviders(
      <Routes>
        <Route path="/book/:eventId" element={<BookPage />} />
      </Routes>,
      { route: '/book/event-1', user: customer },
    );

    expect(
      await screen.findByRole('heading', { name: 'Choose Standing Section' }),
    ).toBeInTheDocument();
    expect(screen.getByText('General Lawn Standing')).toBeInTheDocument();
  });

  it('reports an ApiError while booking', async () => {
    installFetch({
      'GET /events/event-1': makeEvent({ seatsAvailable: 5 }),
      'POST /events/event-1/book': () =>
        new Response(
          JSON.stringify({
            error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough seats are available.' },
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
    });

    renderWithProviders(
      <Routes>
        <Route path="/book/:eventId" element={<BookPage />} />
      </Routes>,
      { route: '/book/event-1', user: customer },
    );

    await screen.findByRole('heading', { name: 'Select Your Seats' });
    await userEvent.click(screen.getByRole('button', { name: /Confirm Booking/ }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Not enough seats are available.');
    });
  });
});
