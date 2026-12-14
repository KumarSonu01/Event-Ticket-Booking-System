import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { loginAdmin } from '../auth/auth.api';
import { useAdminEvents, useAdminMutations, type CreateEventPayload } from './admin.api';
import { useAuth } from '../../shared/auth';
import { ApiError } from '../../shared/api';
import {
  CATEGORY_LABELS,
  eventStatus,
  formatDateTime,
  formatMoney,
} from '../../shared/format';
import { Alert, Button, Card, Field, Icon, Modal } from '../../shared/ui';
import type {
  Event,
  EventCategory,
  EventLayout,
  EventPublicationStatus,
} from '../../shared/types';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as EventCategory[];

const STATUS_LABELS: Record<EventPublicationStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  CANCELLED: 'Cancelled',
};

const STATUS_TONES: Record<EventPublicationStatus, string> = {
  DRAFT: 'bg-light-surface-container-high text-light-on-surface-variant',
  PUBLISHED: 'bg-light-tertiary-container text-light-on-tertiary-container',
  CANCELLED: 'bg-light-error-container text-light-on-error-container',
};

const MAX_IMAGE_BYTES = 300 * 1024;

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  headliner: '',
  venue: '',
  description: '',
  category: 'CONCERT' as EventCategory,
  layout: 'SEATED' as EventLayout,
  status: 'DRAFT' as EventPublicationStatus,
  dateTime: '',
  price: '',
  seats: '',
  imageDataUrl: '',
};

type FormState = typeof EMPTY_FORM;

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** Reads and validates an event artwork file before it is sent to the API. */
function readImageFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    return Promise.reject(new Error('Choose a PNG, JPEG or WebP image.'));
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return Promise.reject(new Error('Image must be 300 KB or smaller.'));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

/** Artwork picker with a local preview, shared by create and edit forms. */
function ImageField({
  id,
  value,
  onChange,
  className = 'sm:col-span-3',
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}): JSX.Element {
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined): Promise<void> {
    if (!file) return;
    try {
      setError(null);
      onChange(await readImageFile(file));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not read that image.');
    }
  }

  return (
    <Field label="Event artwork" htmlFor={id} className={className}>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {value ? (
          <img
            src={value}
            alt="Event artwork preview"
            className="h-20 w-32 rounded border border-light-outline-variant object-cover"
          />
        ) : null}
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => void pick(event.target.files?.[0])}
          className="font-body text-label-md"
        />
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            className="rounded border border-light-outline-variant px-gutter-sm py-gutter-xs font-body text-label-md hover:bg-light-surface-container-low"
          >
            Remove image
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="font-body text-label-md text-light-error">
          {error}
        </p>
      ) : null}
    </Field>
  );
}

/** Locked access gate shown to visitors without an ADMIN session. */
<<<<<<< HEAD
function AdminGate({ sessionError }: { sessionError: string | null }): JSX.Element {
  const { loginAdmin: storeAdminSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
=======
function AdminGate(): JSX.Element {
  const { loginAdminSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
>>>>>>> origin/main
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function unlock(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await loginAdmin({
        email: email.trim(),
        password,
<<<<<<< HEAD
      });
      storeAdminSession(result.user);
=======
        totpCode: totpCode.trim(),
      });
      loginAdminSession(result.user);
>>>>>>> origin/main
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not unlock the admin console.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Organiser &amp; Admin Console
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-3xl">
<<<<<<< HEAD
          Sign in with your administrator email and password to manage events and venue capacity.
=======
          Authenticate with your email, password and authenticator code to create events, update
          details, remove cancelled shows, and expand venue seats.
>>>>>>> origin/main
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <Card className="lg:col-span-5 p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm text-light-primary">
            <Icon name="key" className="text-headline-sm" />
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Admin Access Gate
              </h2>
              <p className="font-body text-label-md text-light-on-surface-variant">
<<<<<<< HEAD
                Administrator credentials required
=======
                Email, password and TOTP verification
>>>>>>> origin/main
              </p>
            </div>
          </div>

<<<<<<< HEAD
          {sessionError ? <Alert tone="error">{sessionError}</Alert> : null}
=======
>>>>>>> origin/main
          {error ? <Alert tone="error">{error}</Alert> : null}

          <form onSubmit={unlock} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-light-on-surface">Admin email</span>
              <input
                type="email"
                aria-label="Admin email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-light-on-surface">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded border-light-outline-variant bg-card-white pr-10 font-body text-body-md"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle password visibility"
                  className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <Icon name="visibility" />
                </button>
              </div>
            </label>

<<<<<<< HEAD
=======
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-light-on-surface">Authenticator code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                aria-label="Authenticator code"
                required
                value={totpCode}
                onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, ''))}
                className="rounded border-light-outline-variant bg-card-white font-mono tracking-[0.3em] text-body-md"
              />
            </label>

>>>>>>> origin/main
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-light-primary hover:bg-light-primary-container text-light-on-primary py-gutter-sm rounded font-body text-label-lg disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="border-t border-light-outline-variant pt-gutter-md">
            <h3 className="font-body text-label-lg text-light-on-surface">Need an admin account?</h3>
            <p className="font-body text-label-md text-light-on-surface-variant">
<<<<<<< HEAD
              Admin accounts are created by the platform team with `npm run seed:admin`.
=======
              Admin accounts are created by the platform team.
>>>>>>> origin/main
            </p>
          </div>
        </Card>

        <div className="lg:col-span-7">
          <Card className="p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Why a separate admin pipeline?
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
<<<<<<< HEAD
              Customers use bearer-token authentication. Administrators use a short-lived,
              HTTP-only cookie session. All admin actions are revalidated by the Stage Pass API.
=======
              Customers sign in with a bearer token; organisers sign in with a password and a
              six-digit authenticator code. The API keeps the admin session in an httpOnly cookie
              that the browser never exposes to JavaScript.
>>>>>>> origin/main
            </p>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
              {[
                'Create events with a unique event code and live seat inventory',
                'Update event details, prices and start times',
                'Expand venue capacity with atomic seat increments',
                'Delete cancelled shows while protecting events with confirmed bookings',
              ].map((item) => (
                <li key={item} className="flex items-start gap-gutter-sm">
                  <Icon name="check_circle" className="text-title-md text-light-tertiary" />
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/events" className="font-body text-label-lg text-light-primary hover:underline">
              ← Back to public events
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Create-event form rendered inside the unlocked console. */
function CreateEventForm({
  busy,
  onPublish,
}: {
  busy: boolean;
  onPublish: (payload: CreateEventPayload) => Promise<boolean>;
}): JSX.Element {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const published = await onPublish({
      eventCode: form.eventCode.trim().toUpperCase(),
      name: form.name.trim(),
      headliner: form.headliner.trim() || undefined,
      venue: form.venue.trim(),
      description: form.description.trim() || undefined,
      category: form.category,
      layout: form.layout,
      status: form.status,
      dateTime: new Date(form.dateTime).toISOString(),
      priceCents: Math.round(Number(form.price) * 100),
      seatsAvailable: Number(form.seats),
      imageDataUrl: form.imageDataUrl || null,
    });
    if (published) {
      setForm(EMPTY_FORM);
    }
  }

  return (
    <Card className="p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
        <h2 className="font-headline text-headline-sm text-light-on-surface">Add New Event</h2>
        <p className="font-body text-label-md text-light-on-surface-variant">
          Draft, publish or cancel — changes appear on the public site immediately
        </p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <Field label="Event code" htmlFor="event-code">
          <input
            id="event-code"
            required
            value={form.eventCode}
            onChange={(event) => update('eventCode', event.target.value)}
            placeholder="SP-101"
            className="rounded border-light-outline-variant bg-card-white font-mono text-body-md uppercase"
          />
        </Field>
        <Field label="Event title" htmlFor="event-title" className="sm:col-span-2">
          <input
            id="event-title"
            required
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <Field label="Category" htmlFor="event-category">
          <select
            id="event-category"
            value={form.category}
            onChange={(event) => update('category', event.target.value as EventCategory)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Headliner / Speaker" htmlFor="event-headliner">
          <input
            id="event-headliner"
            value={form.headliner}
            onChange={(event) => update('headliner', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <Field label="Venue" htmlFor="event-venue">
          <input
            id="event-venue"
            required
            value={form.venue}
            onChange={(event) => update('venue', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <Field label="Description" htmlFor="event-description" className="sm:col-span-3">
          <textarea
            id="event-description"
            rows={3}
            maxLength={5000}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <ImageField
          id="event-image"
          value={form.imageDataUrl}
          onChange={(value) => update('imageDataUrl', value)}
        />
        <Field label="Status" htmlFor="event-status">
          <select
            id="event-status"
            value={form.status}
            onChange={(event) => update('status', event.target.value as EventPublicationStatus)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          >
            {(['DRAFT', 'PUBLISHED', 'CANCELLED'] as const).map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Layout" htmlFor="event-layout">
          <select
            id="event-layout"
            value={form.layout}
            onChange={(event) => update('layout', event.target.value as EventLayout)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          >
            <option value="SEATED">Seated</option>
            <option value="STANDING">Standing</option>
          </select>
        </Field>
        <Field label="Date & time" htmlFor="event-datetime">
          <input
            id="event-datetime"
            type="datetime-local"
            required
            value={form.dateTime}
            onChange={(event) => update('dateTime', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <Field label="Price (₹)" htmlFor="event-price">
          <input
            id="event-price"
            type="number"
            min={1}
            required
            value={form.price}
            onChange={(event) => update('price', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>
        <Field label="Initial seats" htmlFor="event-seats">
          <input
            id="event-seats"
            type="number"
            min={1}
            required
            value={form.seats}
            onChange={(event) => update('seats', event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </Field>

        <div className="sm:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-gutter-xs bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-xs rounded font-body text-label-lg disabled:opacity-60"
          >
            <Icon name="add_circle" />
            {busy ? 'Saving…' : 'Save Event'}
          </button>
        </div>
      </form>
    </Card>
  );
}

/** Manage-events table with search, status/date filters and lifecycle actions. */
function ManageEvents({
  events,
  onEdit,
  onSeats,
  onDelete,
  onStatus,
}: {
  events: Event[];
  onEdit: (event: Event) => void;
  onSeats: (event: Event, seats: number) => void;
  onDelete: (event: Event) => void;
  onStatus: (event: Event, status: EventPublicationStatus) => void;
}): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EventPublicationStatus | 'ALL'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [customSeats, setCustomSeats] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return events.filter((event) => {
      const matchesSearch =
        !needle ||
        event.name.toLowerCase().includes(needle) ||
        event.eventCode.toLowerCase().includes(needle) ||
        event.venue.toLowerCase().includes(needle);
      const matchesStatus = statusFilter === 'ALL' || event.status === statusFilter;
      const day = event.dateTime.slice(0, 10);
      const matchesFrom = !dateFrom || day >= dateFrom;
      const matchesTo = !dateTo || day <= dateTo;
      return matchesSearch && matchesStatus && matchesFrom && matchesTo;
    });
  }, [events, search, statusFilter, dateFrom, dateTo]);

  return (
    <Card className="p-gutter-lg flex flex-col gap-gutter-md overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            Manage Events &amp; Expand Seats
          </h2>
          <p className="font-body text-label-md text-light-on-surface-variant">
            Search, filter by status or date, edit details and publish, unpublish or cancel a show.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-gutter-sm">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-light-on-surface-variant">Search</span>
          <div className="relative">
            <Icon
              name="search"
              className="absolute left-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant text-title-md"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Title, code or venue"
              aria-label="Search admin events"
              className="rounded border-light-outline-variant bg-card-white pl-9 font-body text-body-md"
            />
          </div>
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-light-on-surface-variant">Status</span>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as EventPublicationStatus | 'ALL')
            }
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          >
            <option value="ALL">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-light-on-surface-variant">From</span>
          <input
            type="date"
            aria-label="Filter from date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-light-on-surface-variant">To</span>
          <input
            type="date"
            aria-label="Filter to date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-neutral-canvas border-b border-light-outline-variant font-body text-label-md text-light-on-surface-variant">
              <th className="py-gutter-sm px-gutter-md">Event</th>
              <th className="py-gutter-sm px-gutter-md">Venue &amp; Layout</th>
              <th className="py-gutter-sm px-gutter-md">Price</th>
              <th className="py-gutter-sm px-gutter-md">Seats</th>
              <th className="py-gutter-sm px-gutter-md">Status</th>
              <th className="py-gutter-sm px-gutter-md">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant text-body-md">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-gutter-lg px-gutter-md text-light-on-surface-variant">
                  No events match these filters.
                </td>
              </tr>
            ) : (
              filtered.map((event) => {
                const availability = eventStatus(event);
                return (
                  <tr key={event.id} className="align-top">
                    <td className="py-gutter-sm px-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-body text-label-lg text-light-on-surface">
                          {event.name}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant">
                          {event.eventCode}
                        </span>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {formatDateTime(event.dateTime)}
                        </span>
                        {event.archivedAt ? (
                          <span className="font-body text-label-sm text-light-error">Archived</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <div className="flex flex-col">
                        <span>{event.venue}</span>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {event.layout === 'SEATED' ? 'Seated' : 'Standing'} •{' '}
                          {CATEGORY_LABELS[event.category]}
                        </span>
                      </div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md tabular-nums">
                      {formatMoney(event.priceCents)}
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <div className="flex flex-col gap-gutter-xs">
                        <span
                          className={clsx(
                            'font-body text-label-md',
                            availability === 'SOLD_OUT'
                              ? 'text-light-error'
                              : availability === 'STARTED'
                                ? 'text-warning'
                                : 'text-light-tertiary',
                          )}
                        >
                          {event.seatsAvailable} open
                        </span>
                        <div className="flex items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => onSeats(event, 10)}
                            className="rounded border border-light-outline-variant px-gutter-xs py-gutter-xs font-body text-label-sm hover:bg-light-surface-container-low"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => onSeats(event, 25)}
                            className="rounded border border-light-outline-variant px-gutter-xs py-gutter-xs font-body text-label-sm hover:bg-light-surface-container-low"
                          >
                            +25
                          </button>
                          <input
                            type="number"
                            min={1}
                            aria-label={`Custom seats for ${event.eventCode}`}
                            value={customSeats[event.id] ?? ''}
                            onChange={(event_) =>
                              setCustomSeats((current) => ({
                                ...current,
                                [event.id]: event_.target.value,
                              }))
                            }
                            className="w-16 rounded border-light-outline-variant bg-card-white px-gutter-xs py-gutter-xs font-body text-label-sm"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const count = Number(customSeats[event.id]);
                              if (count > 0) onSeats(event, count);
                            }}
                            className="rounded border border-light-outline-variant px-gutter-xs py-gutter-xs font-body text-label-sm hover:bg-light-surface-container-low"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={clsx(
                          'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md',
                          STATUS_TONES[event.status],
                        )}
                      >
                        {STATUS_LABELS[event.status]}
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <div className="flex flex-wrap gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => onEdit(event)}
                          className="rounded px-gutter-sm py-gutter-xs font-body text-label-md text-light-primary hover:bg-light-surface-container-low"
                        >
                          Edit
                        </button>
                        {event.status !== 'PUBLISHED' ? (
                          <button
                            type="button"
                            onClick={() => onStatus(event, 'PUBLISHED')}
                            className="rounded px-gutter-sm py-gutter-xs font-body text-label-md text-light-tertiary hover:bg-light-tertiary-container/20"
                          >
                            Publish
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onStatus(event, 'DRAFT')}
                            className="rounded px-gutter-sm py-gutter-xs font-body text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low"
                          >
                            Unpublish
                          </button>
                        )}
                        {event.status !== 'CANCELLED' ? (
                          <button
                            type="button"
                            onClick={() => onStatus(event, 'CANCELLED')}
                            className="rounded px-gutter-sm py-gutter-xs font-body text-label-md text-warning hover:bg-warning-container/30"
                          >
                            Cancel
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onDelete(event)}
                          className="rounded px-gutter-sm py-gutter-xs font-body text-label-md text-light-error hover:bg-light-error-container"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Left-column status card shown once an admin session is verified. */
function AdminSessionCard({ email, onLock }: { email?: string; onLock: () => void }): JSX.Element {
  return (
    <Card className="p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
        <Icon name="key" className="text-headline-sm text-light-primary" />
        <div>
          <h2 className="font-headline text-headline-sm text-light-on-surface">Admin Access Gate</h2>
          <p className="font-body text-label-md text-light-on-surface-variant">
<<<<<<< HEAD
            Cookie session verified by the API
=======
            Session verified by the API
>>>>>>> origin/main
          </p>
        </div>
      </div>

      <div className="rounded border border-light-tertiary-container/40 bg-light-tertiary-container/10 p-gutter-sm flex flex-col gap-gutter-xs">
        <p className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-light-on-surface">
          <Icon name="verified_user" className="text-light-tertiary" />
          Admin session unlocked
        </p>
        <p className="font-body text-label-md text-light-on-surface-variant break-words">
          Signed in as {email}
        </p>
      </div>

      <button
        type="button"
        onClick={onLock}
        className="w-full inline-flex items-center justify-center gap-gutter-xs bg-card-white hover:bg-light-surface-container-low text-light-primary border border-light-primary py-gutter-sm rounded font-body text-label-lg transition-colors"
      >
        <Icon name="lock" />
        Lock Session
      </button>

      <div className="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
        <p className="font-body text-label-md text-light-on-surface-variant">
<<<<<<< HEAD
=======
          The admin session expires after 15 minutes of inactivity.
        </p>
        <p className="font-body text-label-md text-light-on-surface-variant">
>>>>>>> origin/main
          Admin accounts are created by the platform team.
        </p>
      </div>
    </Card>
  );
}

/** Organiser console: gate, stats, create form and event management table. */
function AdminConsole(): JSX.Element {
<<<<<<< HEAD
  const { user, logout, logoutAdmin } = useAuth();
  const { data, isPending, isError, error: queryError } = useAdminEvents({});
  const { create, update, patch, remove, seats } = useAdminMutations();
=======
  const { adminUser, logoutAdminSession } = useAuth();
  const { data, isPending } = useAdminEvents({});
  const { create, update, remove, seats } = useAdminMutations();
>>>>>>> origin/main
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState<Event | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM);

  const events = data?.events ?? [];
  const openSeats = events.reduce((total, event) => total + event.seatsAvailable, 0);
  const closed = events.filter((event) => eventStatus(event) !== 'AVAILABLE').length;

  useEffect(() => {
    if (isError && queryError instanceof ApiError && queryError.status === 401) {
      logout();
    }
  }, [isError, queryError, logout]);

  function handleError(caught: unknown): void {
    setNotice(null);
    if (caught instanceof ApiError && caught.status === 401) {
      setError('Your admin session expired. Please sign in again.');
      void logoutAdmin().catch(() => logout());
      return;
    }
    setError(caught instanceof ApiError ? caught.message : 'The admin action failed.');
  }

<<<<<<< HEAD
  async function publish(payload: CreateEventPayload): Promise<boolean> {
=======
  async function lockSession(): Promise<void> {
    setError(null);
    try {
      await logoutAdminSession();
      setNotice(null);
    } catch (caught) {
      handleError(caught);
    }
  }

  function publish(payload: CreateEventPayload): void {
>>>>>>> origin/main
    setError(null);
    try {
      const saved = await create.mutateAsync(payload);
      setNotice(
        saved.status === 'PUBLISHED'
          ? 'Event published; it is visible on the public site.'
          : `Event saved as ${STATUS_LABELS[saved.status].toLowerCase()}.`,
      );
      return true;
    } catch (caught) {
      handleError(caught);
      return false;
    }
  }

  async function lockAdminSession(): Promise<void> {
    try {
      await logoutAdmin();
      setNotice(null);
    } catch (caught) {
      handleError(caught);
    }
  }

  function startEdit(event: Event): void {
    setEditing(event);
    setEditForm({
      eventCode: event.eventCode,
      name: event.name,
      headliner: event.headliner ?? '',
      venue: event.venue,
      description: event.description ?? '',
      category: event.category,
      layout: event.layout,
      status: event.status,
      dateTime: toLocalInput(event.dateTime),
      price: String(event.priceCents / 100),
      seats: String(event.seatsAvailable),
      imageDataUrl: event.imageDataUrl ?? '',
    });
  }

  function submitEdit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!editing) return;
    update.mutate(
      {
        id: editing.id,
        payload: {
          eventCode: editForm.eventCode.trim().toUpperCase(),
          name: editForm.name.trim(),
          headliner: editForm.headliner.trim() || undefined,
          venue: editForm.venue.trim(),
          description: editForm.description.trim() || null,
          category: editForm.category,
          layout: editForm.layout,
          status: editForm.status,
          dateTime: new Date(editForm.dateTime).toISOString(),
          priceCents: Math.round(Number(editForm.price) * 100),
          seatsAvailable: Number(editForm.seats),
          imageDataUrl: editForm.imageDataUrl || null,
        },
      },
      {
        onSuccess: () => {
          setNotice('Event updated.');
          setEditing(null);
        },
        onError: handleError,
      },
    );
  }

  function addSeats(event: Event, count: number): void {
    setError(null);
    seats.mutate(
      { id: event.id, seats: count },
      {
        onSuccess: () => setNotice(`${count} seats added to ${event.eventCode}.`),
        onError: handleError,
      },
    );
  }

  function changeStatus(event: Event, status: EventPublicationStatus): void {
    setError(null);
    patch.mutate(
      { id: event.id, payload: { status } },
      {
        onSuccess: () =>
          setNotice(
            status === 'PUBLISHED'
              ? `${event.eventCode} is now visible on the public site.`
              : `${event.eventCode} is now ${STATUS_LABELS[status].toLowerCase()}.`,
          ),
        onError: handleError,
      },
    );
  }

  function confirmDelete(): void {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        setNotice(
          `${deleting.eventCode} deleted. Events with bookings are archived instead, so ticket holders keep their passes.`,
        );
        setDeleting(null);
      },
      onError: handleError,
    });
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Organiser &amp; Admin Console
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-3xl">
<<<<<<< HEAD
              Create drafts, publish or cancel events, edit venue capacity and upload artwork.
              Published changes appear on the public site immediately.
=======
              Create events, update details, remove cancelled shows, and expand venue seats. Every
              admin action is audited against your session.
>>>>>>> origin/main
            </p>
          </div>
          <button
            type="button"
<<<<<<< HEAD
            onClick={() => void lockAdminSession()}
=======
            onClick={() => void lockSession()}
>>>>>>> origin/main
            className="inline-flex items-center gap-gutter-xs bg-card-white hover:bg-light-surface-container-low text-light-primary border border-light-primary px-gutter-md py-gutter-xs rounded font-body text-label-lg transition-colors shrink-0"
          >
            <Icon name="lock" />
            Lock Session
          </button>
        </div>
      </div>

      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {isError ? (
        <Alert tone="error">
          {queryError instanceof Error ? queryError.message : 'Could not load admin events.'}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <aside className="lg:col-span-4">
          <AdminSessionCard
<<<<<<< HEAD
            email={user?.email}
            onLock={() => void lockAdminSession()}
=======
            email={adminUser?.email}
            onLock={() => void lockSession()}
>>>>>>> origin/main
          />
        </aside>

        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            {[
              { label: 'Listed Events', value: events.length },
              { label: 'Total Open Seats', value: openSeats },
              { label: 'Sold Out / Closed', value: closed },
            ].map((stat) => (
              <Card key={stat.label} className="p-gutter-md">
                <p className="font-body text-label-md text-light-on-surface-variant">{stat.label}</p>
                <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-gutter-xs">
                  {stat.value}
                </p>
              </Card>
            ))}
          </div>

          <CreateEventForm busy={create.isPending} onPublish={publish} />
          {isPending ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading events…</p>
          ) : isError ? null : (
            <ManageEvents
              events={events}
              onEdit={startEdit}
              onSeats={addSeats}
              onDelete={setDeleting}
              onStatus={changeStatus}
            />
          )}
        </section>
      </div>

      {editing ? (
        <Modal title={`Edit ${editing.eventCode}`} onClose={() => setEditing(null)}>
          <form onSubmit={submitEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Field label="Event code" htmlFor="edit-code">
              <input
                id="edit-code"
                required
                value={editForm.eventCode}
                onChange={(event) => setEditForm({ ...editForm, eventCode: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-mono text-body-md uppercase"
              />
            </Field>
            <Field label="Event title" htmlFor="edit-title">
              <input
                id="edit-title"
                required
                value={editForm.name}
                onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <Field label="Headliner / Speaker" htmlFor="edit-headliner">
              <input
                id="edit-headliner"
                value={editForm.headliner}
                onChange={(event) => setEditForm({ ...editForm, headliner: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <Field label="Venue" htmlFor="edit-venue">
              <input
                id="edit-venue"
                required
                value={editForm.venue}
                onChange={(event) => setEditForm({ ...editForm, venue: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <Field label="Category" htmlFor="edit-category">
              <select
                id="edit-category"
                value={editForm.category}
                onChange={(event) =>
                  setEditForm({ ...editForm, category: event.target.value as EventCategory })
                }
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Layout" htmlFor="edit-layout">
              <select
                id="edit-layout"
                value={editForm.layout}
                onChange={(event) =>
                  setEditForm({ ...editForm, layout: event.target.value as EventLayout })
                }
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              >
                <option value="SEATED">Seated</option>
                <option value="STANDING">Standing</option>
              </select>
            </Field>
            <Field label="Description" htmlFor="edit-description" className="sm:col-span-2">
              <textarea
                id="edit-description"
                rows={3}
                maxLength={5000}
                value={editForm.description}
                onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <ImageField
              id="edit-image"
              className="sm:col-span-2"
              value={editForm.imageDataUrl}
              onChange={(value) => setEditForm({ ...editForm, imageDataUrl: value })}
            />
            <Field label="Status" htmlFor="edit-status">
              <select
                id="edit-status"
                value={editForm.status}
                onChange={(event) =>
                  setEditForm({
                    ...editForm,
                    status: event.target.value as EventPublicationStatus,
                  })
                }
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              >
                {(['DRAFT', 'PUBLISHED', 'CANCELLED'] as const).map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date & time" htmlFor="edit-datetime">
              <input
                id="edit-datetime"
                type="datetime-local"
                required
                value={editForm.dateTime}
                onChange={(event) => setEditForm({ ...editForm, dateTime: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <Field label="Price (₹)" htmlFor="edit-price">
              <input
                id="edit-price"
                type="number"
                min={1}
                required
                value={editForm.price}
                onChange={(event) => setEditForm({ ...editForm, price: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <Field label="Open seats" htmlFor="edit-seats">
              <input
                id="edit-seats"
                type="number"
                min={0}
                required
                value={editForm.seats}
                onChange={(event) => setEditForm({ ...editForm, seats: event.target.value })}
                className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
              />
            </Field>
            <div className="sm:col-span-2 flex justify-end gap-gutter-sm">
              <Button variant="secondary" type="button" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleting ? (
        <Modal title={`Delete ${deleting.eventCode}?`} onClose={() => setDeleting(null)}>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Events with confirmed bookings are archived and cancelled instead of being erased, so
            existing ticket holders keep their passes. Events without bookings are removed
            permanently.
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <Button variant="secondary" type="button" onClick={() => setDeleting(null)}>
              Keep Event
            </Button>
            <Button variant="danger" type="button" onClick={confirmDelete} disabled={remove.isPending}>
              {remove.isPending ? 'Deleting…' : 'Delete Event'}
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/** Chooses the locked access gate or the unlocked organiser console. */
export function AdminPage(): JSX.Element {
<<<<<<< HEAD
  const { user, adminSessionPending, adminSessionError } = useAuth();
  if (adminSessionPending) {
    return (
      <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Verifying administrator session…
        </p>
      </div>
    );
  }
  return user?.role === 'ADMIN' ? (
    <AdminConsole />
  ) : (
    <AdminGate sessionError={adminSessionError} />
  );
=======
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminConsole /> : <AdminGate />;
>>>>>>> origin/main
}
