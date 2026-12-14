import { Link } from 'react-router-dom';
import clsx from 'clsx';
import type { Event } from '../../shared/types';
import {
  CATEGORY_LABELS,
  availabilityLabel,
  catalogueAvailabilityLabel,
  eventActionLabel,
  eventStatus,
  formatDay,
  formatMoney,
  formatTime,
} from '../../shared/format';
import { EventImage, Icon } from '../../shared/ui';

/** Availability pill tone derived from the event status. */
function badgeClasses(event: Event): string {
  const status = eventStatus(event);
  if (status === 'STARTED') return 'bg-warning-container text-on-warning-container';
  if (status === 'SOLD_OUT') return 'bg-light-error-container text-light-on-error-container';
  return 'bg-light-tertiary text-light-on-tertiary';
}

/** Renders the card action as a link when bookable, otherwise a disabled button. */
function CardAction({ event, dense }: { event: Event; dense: boolean }): JSX.Element {
  const status = eventStatus(event);
  const label = eventActionLabel(event);
  const sizing = dense
    ? 'px-gutter-md py-gutter-xs rounded font-body text-label-lg'
    : 'px-gutter-md py-gutter-xs rounded font-body text-label-lg';

  if (status !== 'AVAILABLE') {
    return (
      <button
        type="button"
        disabled
        className={clsx(
          'inline-flex items-center justify-center bg-light-surface-dim text-light-on-surface-variant cursor-not-allowed',
          sizing,
        )}
      >
        {label}
      </button>
    );
  }

  return (
    <Link
      to={`/book/${event.id}`}
      className={clsx(
        'inline-flex items-center justify-center bg-light-primary hover:bg-light-primary-container text-light-on-primary transition-colors',
        sizing,
      )}
    >
      {label}
    </Link>
  );
}

/**
 * Event card used on the home page (`dense`) and the catalogue.
 * Imagery is a token-styled placeholder because the export assets expired.
 */
export function EventCard({ event, dense = false }: { event: Event; dense?: boolean }): JSX.Element {
  const dateLabel = dense ? formatDay(event.dateTime) : `${formatDay(event.dateTime)} • ${formatTime(event.dateTime)}`;
  const availability = dense ? availabilityLabel(event) : catalogueAvailabilityLabel(event);

  return (
    <article className="bg-card-white rounded-md border border-light-outline-variant shadow-sm overflow-hidden flex flex-col justify-between h-full">
      <div>
        <div className={clsx('relative overflow-hidden', dense ? 'h-64' : 'h-56')}>
          <EventImage category={event.category} label={`${event.name} artwork`} src={event.imageDataUrl} className="h-full w-full" />
          <span
            role="status"
            className={clsx(
              'absolute top-gutter-sm left-gutter-sm inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md',
              badgeClasses(event),
            )}
          >
            {availability}
          </span>
          <span className="absolute top-gutter-sm right-gutter-sm font-mono text-mono-md bg-header-bg/90 text-on-header px-gutter-sm py-gutter-xs rounded-sm">
            {event.eventCode}
          </span>
        </div>

        <div className={clsx('flex flex-col gap-gutter-xs', dense ? 'p-gutter-md' : 'p-gutter-lg')}>
          {dense ? (
            <span className="font-body text-label-md text-light-primary">
              {CATEGORY_LABELS[event.category]}
            </span>
          ) : (
            <div className="flex flex-wrap gap-gutter-xs">
              <span className="font-body text-label-md text-light-primary bg-light-surface-container-low px-gutter-sm py-gutter-xs rounded-full">
                {CATEGORY_LABELS[event.category]}
              </span>
              <span className="font-body text-label-md text-light-on-surface-variant bg-neutral-canvas px-gutter-sm py-gutter-xs rounded-full">
                {event.layout === 'SEATED' ? 'Seated' : 'Standing'}
              </span>
            </div>
          )}

          <h2 className="font-body text-title-lg text-light-on-surface mt-gutter-xs">{event.name}</h2>
          {event.headliner ? (
            <p className="font-body text-body-md text-light-on-surface-variant">{event.headliner}</p>
          ) : null}
          <p className="font-body text-body-md text-light-on-surface-variant">
            {event.venue} • {dateLabel}
          </p>
        </div>
      </div>

      <footer
        className={clsx(
          'bg-neutral-canvas border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm',
          dense ? 'px-gutter-md py-gutter-sm' : 'px-gutter-lg py-gutter-md',
        )}
      >
        {eventStatus(event) === 'STARTED' ? (
          <span className="font-body text-title-md text-light-on-surface-variant tabular-nums">
            Booking Closed
          </span>
        ) : (
          <span
            className={clsx(
              'font-body text-title-md tabular-nums',
              eventStatus(event) === 'SOLD_OUT'
                ? 'text-light-on-surface-variant'
                : 'text-light-on-surface',
            )}
          >
            {formatMoney(event.priceCents)}
          </span>
        )}
        <CardAction event={event} dense={dense} />
      </footer>
    </article>
  );
}

/** Compact split card used in the home page "Theatre, Culture & Weekend Fairs" row. */
export function SplitEventCard({ event }: { event: Event }): JSX.Element {
  const status = eventStatus(event);
  return (
    <article className="bg-card-white rounded-md border border-light-outline-variant shadow-sm overflow-hidden grid grid-cols-1 sm:grid-cols-5 h-full">
      <div className="relative sm:col-span-2 min-h-48">
        <EventImage category={event.category} label={`${event.name} artwork`} src={event.imageDataUrl} className="h-full w-full" />
        <span className="absolute top-gutter-sm left-gutter-sm font-mono text-mono-md bg-header-bg/90 text-on-header px-gutter-sm py-gutter-xs rounded-sm">
          {event.eventCode}
        </span>
      </div>
      <div className="sm:col-span-3 p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap gap-gutter-xs">
          <span className="font-body text-label-md text-light-primary bg-light-surface-container-low px-gutter-sm py-gutter-xs rounded-full">
            {CATEGORY_LABELS[event.category]}
          </span>
          <span className="font-body text-label-md text-light-on-surface-variant bg-neutral-canvas px-gutter-sm py-gutter-xs rounded-full">
            {event.layout === 'SEATED' ? 'Seated' : 'Standing'}
          </span>
        </div>
        <h3 className="font-body text-title-lg text-light-on-surface">{event.name}</h3>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {event.headliner ? `${event.headliner} • ` : ''}
          {event.venue}
        </p>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          {event.category === 'FESTIVAL'
            ? 'Multi-category weekend pass covering indie film screenings, folk music, and street food.'
            : 'Includes interactive seat map and "View from your seat" preview before checkout.'}
        </p>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {formatMoney(event.priceCents)} onwards • {formatDay(event.dateTime)}
        </p>
        <div className="mt-auto">
          {status === 'AVAILABLE' ? (
            <Link
              to={`/book/${event.id}`}
              className="inline-flex items-center justify-center bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-xs rounded font-body text-label-lg transition-colors"
            >
              {eventActionLabel(event)}
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-gutter-xs bg-light-surface-dim text-light-on-surface-variant px-gutter-lg py-gutter-xs rounded font-body text-label-lg cursor-not-allowed"
            >
              <Icon name={status === 'STARTED' ? 'event_busy' : 'block'} />
              {eventActionLabel(event)}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
