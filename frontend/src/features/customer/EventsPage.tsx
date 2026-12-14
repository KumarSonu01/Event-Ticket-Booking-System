import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { CATEGORY_FILTERS, filterByLayout, useEvents } from '../events/events.api';
import { EventCard } from '../events/EventCard';
import { Skeleton } from '../../shared/ui';
import type { EventLayout, EventSearchFilters } from '../../shared/types';

const SEARCH_KEYS = ['name', 'venue', 'category', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice'] as const;

/** Reads the seven documented search parameters out of the URL. */
function toFilters(search: URLSearchParams): EventSearchFilters {
  return SEARCH_KEYS.reduce<EventSearchFilters>((filters, key) => {
    const value = search.get(key);
    if (value) filters[key] = value;
    return filters;
  }, {});
}

/** Customer events catalogue with category chips and a client-side layout filter. */
export function EventsPage(): JSX.Element {
  const [searchParams, setSearchParams] = useSearchParams();
  const [layout, setLayout] = useState<EventLayout | 'ALL'>('ALL');
  const filters = useMemo(() => toFilters(searchParams), [searchParams]);
  const { data, isPending, isError } = useEvents(filters);

  const category = searchParams.get('category') ?? '';
  const events = filterByLayout(data?.events ?? [], layout);
  const hasActiveFilters = Object.keys(filters).length > 0 || layout !== 'ALL';

  function selectCategory(next: string): void {
    const params = new URLSearchParams(searchParams);
    if (next) params.set('category', next);
    else params.delete('category');
    setSearchParams(params, { replace: false });
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Events in Chakradharpur
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Filter by category, seating format, or availability. Multi-category festivals appear
            across matching tags.
          </p>
          {filters.name ? (
            <p className="mt-gutter-xs font-body text-label-md text-light-primary">
              Search results for “{filters.name}”
            </p>
          ) : null}
        </div>
        <span className="font-body text-label-lg text-light-on-surface-variant tabular-nums">
          Showing {events.length} {events.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      <div className="bg-card-white p-gutter-md rounded-md border border-light-outline-variant mb-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter by category">
          {CATEGORY_FILTERS.map((item) => {
            const active = category === item.id;
            return (
              <button
                key={item.label}
                type="button"
                aria-pressed={active}
                onClick={() => selectCategory(item.id)}
                className={clsx(
                  'px-gutter-md py-gutter-xs rounded-full font-body text-label-lg transition-colors',
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-neutral-canvas text-light-on-surface hover:bg-light-surface-container-low',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="font-body text-label-md text-light-on-surface-variant">Layout:</span>
          {(['ALL', 'SEATED', 'STANDING'] as const).map((option) => {
            const active = layout === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setLayout(option)}
                className={clsx(
                  'text-label-md',
                  active
                    ? 'text-light-primary underline'
                    : 'text-light-on-surface-variant hover:text-light-primary',
                )}
              >
                {option === 'ALL' ? 'All' : option === 'SEATED' ? 'Seated' : 'Standing'}
              </button>
            );
          })}
        </div>
      </div>

      {isPending ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-96" />
          ))}
        </div>
      ) : isError ? (
        <p role="alert" className="font-body text-body-md text-light-error">
          Could not load events. Is the Stage Pass API running?
        </p>
      ) : events.length === 0 ? (
        <div className="bg-card-white rounded-md border border-light-outline-variant p-gutter-xl text-center">
          <p className="font-body text-body-md text-light-on-surface-variant">
            {hasActiveFilters
              ? 'No events match these filters yet.'
              : 'No events yet. Check back soon.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </main>
  );
}
