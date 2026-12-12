import { Link } from 'react-router-dom';
import { useEvents } from '../events/events.api';
import { EventCard, SplitEventCard } from '../events/EventCard';
import { CATEGORY_LABELS, formatDay, formatTime } from '../../shared/format';
import { EventImage, Icon, Skeleton } from '../../shared/ui';
import type { EventCategory } from '../../shared/types';

const CATEGORY_TILES: Array<{ label: string; category: EventCategory; icon: string; blurb: string }> = [
  {
    label: 'Live Music & Comedy',
    category: 'CONCERT',
    icon: 'music_note',
    blurb: 'Concerts, stand-up & open mics with seated and standing zones.',
  },
  {
    label: 'Theatre & Arts',
    category: 'THEATRE',
    icon: 'theater_comedy',
    blurb: 'Plays, musicals & poetry with "View from your seat" preview.',
  },
  {
    label: 'Sports & Matches',
    category: 'SPORTS',
    icon: 'stadium',
    blurb: 'Football, cricket & kabaddi fixtures with live sell-out tracking.',
  },
  {
    label: 'Tech & Business',
    category: 'CONFERENCE',
    icon: 'terminal',
    blurb: 'Multi-day summits, speaker headliners & tiered passes.',
  },
  {
    label: 'Festivals & Culture',
    category: 'FESTIVAL',
    icon: 'festival',
    blurb: 'Film, food fairs & art exhibitions combining multiple categories.',
  },
];

const FEATURED_CODE = 'MB-201';

/** Customer home page mirroring the Stitch home screen. */
export function HomePage(): JSX.Element {
  const { data, isPending, isError } = useEvents({});
  const events = data?.events ?? [];
  const featured = events.find((event) => event.eventCode === FEATURED_CODE) ?? events[0] ?? null;
  const recommended = events.slice(0, 4);
  const splitEvents = [events.find((event) => event.category === 'THEATRE'), events.find((event) => event.category === 'FESTIVAL')].filter(
    (event): event is NonNullable<typeof event> => Boolean(event),
  );

  return (
    <div className="flex flex-col">
      <section className="bg-header-bg py-gutter-lg">
        <div className="max-w-7xl mx-auto px-gutter-lg">
          <div className="relative rounded-lg overflow-hidden bg-subnav-bg min-h-72 flex items-end">
            {featured ? (
              <EventImage
                category={featured.category}
                label={`${featured.name} artwork`}
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <div className="absolute inset-0 bg-subnav-bg" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-header-bg/95 via-header-bg/75 to-transparent" />
            <div className="relative z-10 p-gutter-xl max-w-2xl flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center bg-light-primary text-light-on-primary px-gutter-sm py-gutter-xs rounded-full font-body text-label-md">
                  Featured Tonight
                </span>
                <span className="font-mono text-mono-md text-on-header bg-header-bg/80 px-gutter-sm py-gutter-xs rounded-sm">
                  {featured?.eventCode ?? 'SP-100'}
                </span>
              </div>
              <h1 className="font-headline text-display-lg text-on-header text-balance">
                Your next night out, one tap away.
              </h1>
              <p className="font-body text-body-lg text-on-subnav text-pretty">
                Discover live concerts, stand-up comedy, theatre, sports, and summits across
                Chakradharpur. Pick your exact seat or standing zone and get an instant digital
                pass.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  to={featured ? `/book/${featured.id}` : '/events'}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-sm rounded font-body transition-colors duration-state-change"
                >
                  <Icon name="confirmation_number" className="text-title-md" />
                  <span className="font-body text-label-lg">Book Tickets Now</span>
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center justify-center gap-gutter-sm bg-card-white/15 hover:bg-card-white/25 text-on-header border border-on-subnav/40 px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors"
                >
                  Browse All Events
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl w-full">
        <div className="flex items-baseline justify-between gap-gutter-md mb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Recommended Shows &amp; Matches
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Live availability, real-time seat counts, and instant digital passes
            </p>
          </div>
          <Link to="/events" className="font-body text-label-lg text-light-primary hover:underline shrink-0">
            See All ›
          </Link>
        </div>

        {isPending ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-96" />
            ))}
          </div>
        ) : isError ? (
          <p role="alert" className="font-body text-body-md text-light-error">
            Could not load events. Is the Stage Pass API running?
          </p>
        ) : recommended.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant">
            No upcoming shows right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {recommended.map((event) => (
              <EventCard key={event.id} event={event} dense />
            ))}
          </div>
        )}
      </section>

      <section className="bg-card-white border-y border-light-outline-variant py-gutter-xl">
        <div className="max-w-7xl mx-auto px-gutter-lg">
          <h2 className="font-headline text-headline-lg text-light-on-surface mb-gutter-xs">
            Explore Live Categories
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
            Seated auditoriums, standing concert lawns, high-demand matches, and multi-tag
            festivals
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            {CATEGORY_TILES.map((tile) => (
              <Link
                key={tile.label}
                to={`/events?category=${tile.category}`}
                className="p-gutter-md rounded-md bg-neutral-canvas hover:bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm transition-colors"
              >
                <Icon name={tile.icon} className="text-headline-sm text-light-primary" />
                <h3 className="font-body text-title-md text-light-on-surface">{tile.label}</h3>
                <p className="font-body text-label-md text-light-on-surface-variant">{tile.blurb}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-gutter-md mb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Theatre, Culture &amp; Weekend Fairs
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Curated local experiences with guaranteed seat locking
            </p>
          </div>
          <Link to="/events" className="font-body text-label-lg text-light-primary hover:underline shrink-0">
            View Calendar ›
          </Link>
        </div>

        {splitEvents.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant">
            Theatre and festival programming returns soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            {splitEvents.map((event) => (
              <SplitEventCard key={event.id} event={event} />
            ))}
          </div>
        )}

        {featured ? (
          <p className="mt-gutter-lg font-mono text-label-sm text-light-on-surface-variant">
            Featured {featured.eventCode} • {CATEGORY_LABELS[featured.category]} •{' '}
            {formatDay(featured.dateTime)} at {formatTime(featured.dateTime)}
          </p>
        ) : null}
      </section>
    </div>
  );
}
