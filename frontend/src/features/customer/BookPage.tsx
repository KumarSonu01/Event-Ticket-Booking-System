import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { useEvent } from '../events/events.api';
import { useBookTickets } from '../bookings/bookings.api';
import { ApiError } from '../../shared/api';
import {
  availabilityLabel,
  eventStatus,
  formatMoney,
  formatTime,
  formatLongDay,
  seededValue,
} from '../../shared/format';
import { Alert, Button, Card, EventImage, Icon, Skeleton } from '../../shared/ui';
import type { Event } from '../../shared/types';

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const COLUMNS = 10;
const MAX_TICKETS = 6;

interface Seat {
  label: string;
  taken: boolean;
}

/** Builds a deterministic visual seat map (labels are not persisted by the API). */
function buildSeats(eventId: string): Seat[] {
  return ROWS.flatMap((row, rowIndex) =>
    Array.from({ length: COLUMNS }, (_, columnIndex) => ({
      label: `${row}${columnIndex + 1}`,
      taken: seededValue(eventId, rowIndex * COLUMNS + columnIndex) % 5 === 0,
    })),
  );
}

function SeatMap({
  event,
  tickets,
  selected,
  onToggle,
}: {
  event: Event;
  tickets: number;
  selected: string[];
  onToggle: (label: string) => void;
}): JSX.Element {
  const seats = useMemo(() => buildSeats(event.id), [event.id]);

  return (
    <Card className="p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-headline text-headline-md text-light-on-surface">Select Your Seats</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {event.venue} • {event.seatsAvailable} seats remaining • Seats lock atomically on
            confirm
          </p>
        </div>
        <div className="flex items-center gap-gutter-md font-body text-label-md text-light-on-surface-variant">
          <span className="inline-flex items-center gap-gutter-xs">
            <span className="h-3 w-3 rounded-sm bg-light-surface-container-high border border-light-outline-variant" />
            Available
          </span>
          <span className="inline-flex items-center gap-gutter-xs">
            <span className="h-3 w-3 rounded-sm bg-light-primary" />
            Selected
          </span>
          <span className="inline-flex items-center gap-gutter-xs">
            <span className="h-3 w-3 rounded-sm bg-light-on-surface-variant/40" />
            Taken
          </span>
        </div>
      </div>

      <div className="rounded-md bg-header-bg text-on-header text-center py-gutter-sm font-mono text-mono-md tracking-[0.4em]">
        MAIN STAGE — ALL EYES HERE
      </div>

      <div className="flex flex-col gap-gutter-xs items-center overflow-x-auto">
        {ROWS.map((row) => (
          <div key={row} className="flex items-center gap-gutter-sm">
            <span className="w-5 font-mono text-label-md text-light-on-surface-variant">{row}</span>
            <div className="flex gap-gutter-xs">
              {seats
                .filter((seat) => seat.label.startsWith(row))
                .map((seat) => {
                  const isSelected = selected.includes(seat.label);
                  const disabled = seat.taken || (!isSelected && selected.length >= tickets);
                  return (
                    <button
                      key={seat.label}
                      type="button"
                      aria-label={`Seat ${seat.label}${seat.taken ? ' taken' : ''}`}
                      aria-pressed={isSelected}
                      disabled={disabled}
                      onClick={() => onToggle(seat.label)}
                      className={clsx(
                        'h-7 w-7 rounded-sm border text-[10px] font-mono transition-colors',
                        seat.taken
                          ? 'bg-light-on-surface-variant/40 border-transparent cursor-not-allowed'
                          : isSelected
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface-container-high border-light-outline-variant hover:border-light-primary',
                        disabled && !seat.taken && !isSelected ? 'opacity-40 cursor-not-allowed' : '',
                      )}
                    >
                      {seat.taken ? '' : seat.label.slice(1)}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
        <EventImage
          category={event.category}
          label="View from your seat preview"
          className="h-28 w-full rounded"
        />
        <div className="flex flex-col gap-gutter-xs">
          <span className="inline-flex items-center gap-gutter-xs font-body text-label-md text-light-primary">
            <Icon name="visibility" />
            View From Your Seat
          </span>
          <h3 className="font-body text-title-md text-light-on-surface">
            Row C — Centre Auditorium Sightline
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Unobstructed direct line of sight to the mic stand. Ideal acoustics for stand-up comedy
            and theatre.
          </p>
        </div>
      </div>
    </Card>
  );
}

function StandingSection({ event }: { event: Event }): JSX.Element {
  return (
    <Card className="p-gutter-lg flex flex-col gap-gutter-md">
      <div>
        <h2 className="font-headline text-headline-md text-light-on-surface">
          Choose Standing Section
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {event.venue} • {event.seatsAvailable} passes available • Open-air standing concert
        </p>
      </div>
      <div className="text-left p-gutter-lg rounded-md border-2 border-light-primary bg-light-surface-container-low flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-body text-title-md text-light-on-surface">
            General Lawn Standing
          </span>
          <span className="font-body text-label-md text-light-tertiary">
            {event.seatsAvailable} left
          </span>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Open-air lawn access with clear stage acoustics and food stalls nearby.
        </p>
        <p className="font-body text-title-md text-light-on-surface">
          {formatMoney(event.priceCents)} / pass
        </p>
      </div>
      <p className="font-body text-label-md text-light-on-surface-variant">
        Standing passes are general admission; arrive early for the best spot.
      </p>
    </Card>
  );
}

/** Checkout page: seat/standing selection, ticket stepper and simulated payment. */
export function BookPage(): JSX.Element {
  const { eventId = '' } = useParams();
  const { data: event, isPending, isError } = useEvent(eventId);
  const booking = useBookTickets(eventId);
  const [tickets, setTickets] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  if (isPending) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <Skeleton className="h-96" />
      </main>
    );
  }

  if (isError || !event) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <Alert tone="error">This event could not be found.</Alert>
      </main>
    );
  }

  const status = eventStatus(event);
  const bookable = status === 'AVAILABLE';
  const maxTickets = Math.min(MAX_TICKETS, event.seatsAvailable) || 1;
  const total = event.priceCents * tickets;
  const error = booking.error instanceof ApiError ? booking.error.message : null;

  function updateTickets(next: number): void {
    const clamped = Math.max(1, Math.min(maxTickets, next));
    setTickets(clamped);
    setSelected((current) => (current.length > clamped ? current.slice(0, clamped) : current));
  }

  function toggleSeat(label: string): void {
    setSelected((current) => {
      if (current.includes(label)) return current.filter((seat) => seat !== label);
      if (current.length >= tickets) return current;
      return [...current, label];
    });
  }

  if (booking.isSuccess) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <Card className="p-gutter-xl flex flex-col gap-gutter-md items-start">
          <span className="inline-flex items-center gap-gutter-sm text-light-tertiary font-body text-title-md">
            <Icon name="check_circle" />
            Booking Confirmed!
          </span>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Pass ID <span className="font-mono text-light-on-surface">{booking.data.reference}</span>{' '}
            is ready in your dashboard.
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {event.name} • {event.venue} • {formatLongDay(event.dateTime)} at{' '}
            {formatTime(event.dateTime)}
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            <Link
              to="/my-bookings"
              className="inline-flex items-center justify-center bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-xs rounded font-body text-label-lg"
            >
              View Digital Ticket ›
            </Link>
            <Link
              to="/events"
              className="inline-flex items-center justify-center bg-card-white border border-light-outline-variant text-light-on-surface px-gutter-lg py-gutter-xs rounded font-body text-label-lg"
            >
              Browse More Events
            </Link>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
      <div className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link
            to="/events"
            className="inline-flex items-center gap-gutter-xs text-on-subnav bg-subnav-bg hover:text-on-header px-gutter-sm py-gutter-xs rounded"
          >
            <Icon name="arrow_back" />
            Events
          </Link>
          <div>
            <h1 className="font-headline text-headline-sm text-light-on-surface">{event.name}</h1>
            <p className="font-mono text-label-md text-light-on-surface-variant">{event.eventCode}</p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {event.headliner ? `${event.headliner} • ` : ''}
              {event.venue} • {formatLongDay(event.dateTime)} • {formatTime(event.dateTime)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <span className="px-gutter-md py-gutter-xs rounded font-body text-label-md bg-light-primary text-light-on-primary">
            {event.layout === 'SEATED' ? `Seated (${event.eventCode})` : `Standing (${event.eventCode})`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {event.layout === 'SEATED' ? (
            <SeatMap event={event} tickets={tickets} selected={selected} onToggle={toggleSeat} />
          ) : (
            <StandingSection event={event} />
          )}

          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Number of Passes
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Maximum 6 passes per booking
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-label="Remove ticket"
                  onClick={() => updateTickets(tickets - 1)}
                  disabled={tickets <= 1}
                  className="w-9 h-9 rounded border border-light-outline-variant bg-card-white font-body text-title-lg text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                >
                  -
                </button>
                <span className="w-8 text-center font-mono text-title-lg tabular-nums">{tickets}</span>
                <button
                  type="button"
                  aria-label="Add ticket"
                  onClick={() => updateTickets(tickets + 1)}
                  disabled={tickets >= maxTickets}
                  className="w-9 h-9 rounded border border-light-outline-variant bg-card-white font-body text-title-lg text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </Card>
        </section>

        <aside className="lg:col-span-4">
          <Card className="p-gutter-lg flex flex-col gap-gutter-md lg:sticky lg:top-24">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Booking Summary</h2>
            <span className="self-start font-mono text-label-md bg-neutral-canvas px-gutter-sm py-gutter-xs rounded-sm">
              {event.eventCode}
            </span>

            <dl className="flex flex-col gap-gutter-sm font-body text-body-md">
              <div className="flex items-start justify-between gap-gutter-md">
                <dt className="text-light-on-surface-variant">Event</dt>
                <dd className="text-right text-light-on-surface">{event.name}</dd>
              </div>
              <div className="flex items-start justify-between gap-gutter-md">
                <dt className="text-light-on-surface-variant">Venue</dt>
                <dd className="text-right text-light-on-surface">{event.venue}</dd>
              </div>
              <div className="flex items-start justify-between gap-gutter-md">
                <dt className="text-light-on-surface-variant">
                  {event.layout === 'SEATED' ? 'Selection' : 'Section'}
                </dt>
                <dd className="text-right text-light-on-surface">
                  {event.layout === 'SEATED'
                    ? selected.length > 0
                      ? selected.join(', ')
                      : 'Choose seats'
                    : 'General Lawn'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-gutter-md">
                <dt className="text-light-on-surface-variant">Ticket Price × Qty</dt>
                <dd className="text-right text-light-on-surface tabular-nums">
                  {formatMoney(event.priceCents)} × {tickets}
                </dd>
              </div>
            </dl>

            <div className="border-t border-light-outline-variant pt-gutter-md flex items-center justify-between">
              <span className="font-body text-label-lg text-light-on-surface">Total Payable</span>
              <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                {formatMoney(total)}
              </span>
            </div>

            <p className="flex items-start gap-gutter-xs font-body text-label-md text-light-on-surface-variant">
              <Icon name="verified_user" className="text-title-md shrink-0" />
              Payment is simulated. Booking records total as ticket price × tickets. No real money
              moves.
            </p>

            {error ? <Alert tone="error">{error}</Alert> : null}
            {!bookable ? (
              <Alert tone="info">
                {status === 'STARTED'
                  ? 'This event has already started. Booking is closed.'
                  : 'This event is sold out.'}
              </Alert>
            ) : null}

            <Button
              type="button"
              onClick={() => booking.mutate(tickets)}
              disabled={!bookable || booking.isPending}
              className="w-full py-gutter-sm"
            >
              <Icon name="confirmation_number" />
              {booking.isPending ? 'Confirming…' : `Confirm Booking (${formatMoney(total)})`}
            </Button>
            {status === 'AVAILABLE' ? (
              <p className="font-body text-label-md text-light-on-surface-variant text-center">
                {availabilityLabel(event)} • Instant QR pass
              </p>
            ) : null}
          </Card>
        </aside>
      </div>
    </main>
  );
}
