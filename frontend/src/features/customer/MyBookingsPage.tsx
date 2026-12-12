import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import clsx from 'clsx';
import { useCancelBooking, useMyBookings } from '../bookings/bookings.api';
import { useAuth } from '../../shared/auth';
import { ApiError } from '../../shared/api';
import {
  eventStatus,
  formatDateTime,
  formatLongDay,
  formatMoney,
  formatTime,
  initials,
} from '../../shared/format';
import { Alert, Button, Card, Icon, Modal, Skeleton } from '../../shared/ui';
import type { Booking } from '../../shared/types';

function bookingIsPast(booking: Booking): boolean {
  return booking.status === 'CANCELLED' || eventStatus(booking.event) === 'STARTED';
}

function allocationLabel(booking: Booking): { label: string; value: string } {
  return booking.event.layout === 'SEATED'
    ? { label: 'Seats', value: 'Row C: centre allocation' }
    : { label: 'Section', value: 'General Lawn' };
}

/** Customer ticket dashboard with stats, cancellations and a QR door pass. */
export function MyBookingsPage(): JSX.Element {
  const { user } = useAuth();
  const { data, isPending, isError } = useMyBookings();
  const cancel = useCancelBooking();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isPending) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <Skeleton className="h-96" />
      </main>
    );
  }

  if (isError) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <Alert tone="error">Could not load your bookings.</Alert>
      </main>
    );
  }

  const bookings = data?.bookings ?? [];
  const upcoming = bookings.filter((booking) => !bookingIsPast(booking));
  const past = bookings.filter(bookingIsPast);
  const visible = tab === 'upcoming' ? upcoming : past;
  const activePass =
    bookings.find((booking) => booking.id === selectedId && booking.status === 'CONFIRMED') ??
    upcoming[0] ??
    null;

  const openPass = (booking: Booking): void => {
    setSelectedId(booking.id);
    setTab(bookingIsPast(booking) ? 'past' : 'upcoming');
  };

  function confirmCancel(): void {
    if (!pendingCancel) return;
    cancel.mutate(pendingCancel.id, {
      onSuccess: () => {
        setNotice('Booking cancelled.');
        setPendingCancel(null);
      },
    });
  }

  const cancelError = cancel.error instanceof ApiError ? cancel.error.message : null;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">My Ticket Dashboard</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Show your digital QR pass at the venue door, or cancel before the show starts.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-gutter-xs bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-md py-gutter-xs rounded font-body text-label-lg"
        >
          <Icon name="add" />
          Book Another Show
        </Link>
      </div>

      {notice ? (
        <Alert tone="success" className="mb-gutter-lg">
          {notice}
        </Alert>
      ) : null}
      {cancelError ? (
        <Alert tone="error" className="mb-gutter-lg">
          {cancelError}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md mb-gutter-xl">
        {[
          { label: 'Upcoming Shows', value: upcoming.length, icon: 'event_available' },
          {
            label: 'Active Tickets',
            value: upcoming.reduce((total, booking) => total + booking.tickets, 0),
            icon: 'confirmation_number',
          },
          { label: 'Past Attended', value: past.length, icon: 'history' },
        ].map((stat) => (
          <Card key={stat.label} className="p-gutter-lg flex items-center justify-between">
            <div>
              <p className="font-body text-label-md text-light-on-surface-variant">{stat.label}</p>
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {stat.value}
              </p>
            </div>
            <Icon name={stat.icon} className="text-headline-lg text-light-primary" />
          </Card>
        ))}
      </div>

      {bookings.length === 0 ? (
        <Card className="p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <Icon name="event_busy" className="text-[40px] text-light-primary" />
          <h2 className="font-headline text-headline-sm text-light-on-surface">No bookings yet.</h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            Pick a show from the catalogue and your digital QR pass will appear here instantly.
          </p>
          <Link
            to="/events"
            className="bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-xs rounded font-body text-label-lg"
          >
            Browse Events
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <section className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">Your Bookings</h2>
              <div className="flex gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setTab('upcoming')}
                  className={clsx(
                    'px-gutter-md py-gutter-xs rounded font-body text-label-md',
                    tab === 'upcoming'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface',
                  )}
                >
                  Upcoming ({upcoming.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('past')}
                  className={clsx(
                    'px-gutter-md py-gutter-xs rounded font-body text-label-md',
                    tab === 'past'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface',
                  )}
                >
                  Past ({past.length})
                </button>
              </div>
            </div>

            {visible.length === 0 ? (
              <Card className="p-gutter-lg">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Nothing in this tab yet.
                </p>
              </Card>
            ) : (
              visible.map((booking) => {
                const pastShow = bookingIsPast(booking);
                const allocation = allocationLabel(booking);
                return (
                  <article
                    key={booking.id}
                    className="bg-card-white rounded-md border border-light-outline-variant shadow-sm overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span
                          className={clsx(
                            'inline-flex items-center rounded-full px-gutter-sm py-gutter-xs font-body text-label-md',
                            booking.status === 'CONFIRMED'
                              ? 'bg-light-tertiary text-light-on-tertiary'
                              : 'bg-light-error-container text-light-on-error-container',
                          )}
                        >
                          {booking.status === 'CONFIRMED' ? (pastShow ? 'Attended' : 'Confirmed') : 'Cancelled'}
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface-variant">
                          {booking.event.eventCode} • {booking.reference}
                        </span>
                      </div>
                      <h3 className="font-body text-title-lg text-light-on-surface">
                        {booking.event.name}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {booking.event.headliner ? `${booking.event.headliner} • ` : ''}
                        {booking.event.venue}
                      </p>
                      <p className="font-body text-title-md text-light-on-surface tabular-nums">
                        {formatMoney(booking.totalPriceCents)}
                      </p>
                      <dl className="grid grid-cols-3 gap-gutter-sm border-t border-light-outline-variant pt-gutter-sm font-body text-label-md">
                        <div>
                          <dt className="text-light-on-surface-variant">Showtime</dt>
                          <dd className="text-light-on-surface">
                            {formatLongDay(booking.event.dateTime).replace(/^\w+, /, '')} •{' '}
                            {formatTime(booking.event.dateTime)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-light-on-surface-variant">{allocation.label}</dt>
                          <dd className="text-light-on-surface">{allocation.value}</dd>
                        </div>
                        <div>
                          <dt className="text-light-on-surface-variant">Total</dt>
                          <dd className="text-light-on-surface">
                            {booking.tickets} × {formatMoney(booking.event.priceCents)}
                          </dd>
                        </div>
                      </dl>
                      {pastShow ? (
                        <p className="font-body text-label-md text-light-on-surface-variant">
                          {booking.status === 'CANCELLED'
                            ? 'This booking was cancelled. Seats were released back to the venue.'
                            : 'Event has already started / completed. Cancellation is closed.'}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-gutter-sm mt-gutter-xs">
                          <button
                            type="button"
                            onClick={() => openPass(booking)}
                            className="inline-flex items-center gap-gutter-xs bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-md py-gutter-xs rounded font-body text-label-md"
                          >
                            <Icon name="qr_code_2" />
                            View Digital Pass
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingCancel(booking)}
                            className="inline-flex items-center gap-gutter-xs bg-light-error-container hover:bg-light-error/20 text-light-on-error-container px-gutter-md py-gutter-xs rounded font-body text-label-md"
                          >
                            <Icon name="cancel" />
                            Cancel Booking
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>

          <aside className="lg:col-span-5">
            {activePass ? (
              <div className="bg-card-white rounded-md border border-light-outline-variant shadow-sm overflow-hidden lg:sticky lg:top-24">
                <div className="bg-header-bg text-on-header px-gutter-lg py-gutter-md">
                  <p className="font-mono text-label-sm uppercase tracking-[0.3em] text-on-subnav">
                    Digital Door Pass
                  </p>
                  <h2 className="font-headline text-headline-sm text-on-header mt-gutter-xs">
                    {activePass.event.name}
                  </h2>
                  <p className="font-mono text-mono-md text-on-subnav">{activePass.event.eventCode}</p>
                </div>
                <div className="p-gutter-lg flex flex-col items-center gap-gutter-sm">
                  <div className="bg-card-white p-gutter-md rounded-md border border-light-outline-variant">
                    <QRCodeSVG
                      value={`stagepass://${activePass.reference}`}
                      size={168}
                      role="img"
                      aria-label={`QR code for ${activePass.reference}`}
                    />
                  </div>
                  <p className="font-mono text-title-md text-light-on-surface">
                    {activePass.reference}
                  </p>
                  <p className="font-body text-label-md text-light-on-surface-variant">
                    Present this QR code at the venue entrance
                  </p>
                </div>
                <dl className="divide-y divide-light-outline-variant border-t border-light-outline-variant font-body text-body-md">
                  {[
                    { label: 'Attendee', value: user?.name ?? 'Guest' },
                    { label: 'Venue', value: activePass.event.venue },
                    {
                      label: 'Showtime',
                      value: `${formatLongDay(activePass.event.dateTime)} • ${formatTime(
                        activePass.event.dateTime,
                      )}`,
                    },
                    { label: 'Allocation', value: allocationLabel(activePass).value },
                  ].map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-gutter-md px-gutter-lg py-gutter-sm">
                      <dt className="text-light-on-surface-variant">{row.label}</dt>
                      <dd className="text-right text-light-on-surface">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="px-gutter-lg py-gutter-md bg-neutral-canvas flex items-center gap-gutter-sm">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-light-secondary-container text-[11px] font-semibold text-light-on-secondary-container">
                    {initials(user?.name ?? '')}
                  </span>
                  <div>
                    <p className="font-body text-label-md text-light-on-surface">{user?.name}</p>
                    <p className="font-body text-label-sm text-light-on-surface-variant">
                      {formatDateTime(activePass.bookedAt)} • Confirmed
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <Card className="p-gutter-lg">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Select an upcoming booking to view its digital door pass.
                </p>
              </Card>
            )}
          </aside>
        </div>
      )}

      {pendingCancel ? (
        <Modal title="Cancel this booking?" onClose={() => setPendingCancel(null)}>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {pendingCancel.tickets} pass(es) for {pendingCancel.event.name} will be released back to
            the venue immediately.
          </p>
          <div className="flex flex-wrap gap-gutter-sm justify-end">
            <Button variant="secondary" type="button" onClick={() => setPendingCancel(null)}>
              Keep Booking
            </Button>
            <Button
              variant="danger"
              type="button"
              onClick={confirmCancel}
              disabled={cancel.isPending}
            >
              {cancel.isPending ? 'Cancelling…' : 'Yes, cancel booking'}
            </Button>
          </div>
        </Modal>
      ) : null}
    </main>
  );
}
