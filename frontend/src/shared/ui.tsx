import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { EventCategory } from './types';

/** Material Symbols icon. */
export function Icon({ name, className }: { name: string; className?: string }): JSX.Element {
  return (
    <span className={clsx('material-symbols-outlined', className)} aria-hidden="true">
      {name}
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-light-primary hover:bg-light-primary-container text-light-on-primary transition-colors duration-state-change',
  secondary:
    'bg-card-white border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors',
  ghost: 'text-light-primary hover:bg-light-surface-container-low transition-colors',
  danger: 'bg-light-error-container text-light-on-error-container hover:bg-light-error/10 transition-colors',
  dark: 'bg-header-bg text-on-header hover:bg-subnav-bg transition-colors',
};

/** Primary/secondary action button styled with reference tokens. */
export function Button({
  variant = 'primary',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }): JSX.Element {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-gutter-sm rounded px-gutter-md py-gutter-xs font-body text-label-lg disabled:cursor-not-allowed disabled:bg-light-surface-dim disabled:text-light-on-surface-variant disabled:hover:bg-light-surface-dim',
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type BadgeVariant = 'success' | 'error' | 'warning';

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  success: 'bg-light-tertiary text-light-on-tertiary',
  error: 'bg-light-error-container text-light-on-error-container',
  warning: 'bg-warning-container text-on-warning-container',
};

/** Pill badge used for availability and booking state. */
export function Badge({
  variant,
  children,
  className,
}: {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <span
      role="status"
      className={clsx(
        'inline-flex items-center rounded-full px-gutter-sm py-gutter-xs font-body text-label-md',
        BADGE_VARIANTS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Inline feedback alert. */
export function Alert({
  tone,
  children,
  className,
}: {
  tone: 'success' | 'error' | 'info';
  children: ReactNode;
  className?: string;
}): JSX.Element {
  const tones = {
    success: 'bg-light-tertiary-container text-light-on-tertiary-container',
    error: 'bg-light-error-container text-light-on-error-container',
    info: 'bg-light-surface-container-low text-light-on-surface',
  };
  return (
    <div role="alert" className={clsx('rounded p-gutter-md font-body text-body-md', tones[tone], className)}>
      {children}
    </div>
  );
}

/** Labelled form field with inline validation message. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <div className={clsx('flex flex-col gap-gutter-xs', className)}>
      <label htmlFor={htmlFor} className="font-body text-label-lg text-light-on-surface">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="font-body text-label-md text-light-on-surface-variant">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="font-body text-label-md text-light-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Card surface with the reference anatomy. */
export function Card({ children, className }: { children: ReactNode; className?: string }): JSX.Element {
  return (
    <section
      className={clsx(
        'bg-card-white rounded-md border border-light-outline-variant shadow-sm',
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Skeleton loading block. */
export function Skeleton({ className }: { className?: string }): JSX.Element {
  return <div className={clsx('animate-pulse rounded bg-light-surface-container-high', className)} />;
}

/** Placeholder visual used in place of expired Stitch imagery. */
export function EventImage({
  category,
  className,
  label,
  src,
}: {
  category: EventCategory;
  className?: string;
  label?: string;
  src?: string | null;
}): JSX.Element {
  if (src) {
    return (
      <div className={clsx('relative overflow-hidden bg-subnav-bg', className)}>
        <img
          src={src}
          alt={label ?? 'Event artwork'}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }
  const icons: Record<EventCategory, string> = {
    CONCERT: 'music_note',
    COMEDY: 'theater_comedy',
    THEATRE: 'theater_comedy',
    SPORTS: 'stadium',
    CONFERENCE: 'terminal',
    FESTIVAL: 'festival',
  };
  return (
    <div
      className={clsx(
        'relative flex items-center justify-center overflow-hidden bg-subnav-bg text-on-subnav',
        className,
      )}
      role="img"
      aria-label={label ?? 'Event artwork placeholder'}
    >
      <span className="material-symbols-outlined absolute text-[120px] opacity-10" aria-hidden="true">
        {icons[category]}
      </span>
      <span className="relative flex flex-col items-center gap-gutter-xs opacity-70">
        <Icon name={icons[category]} className="text-headline-lg" />
        <span className="font-mono text-label-sm uppercase tracking-wide">Stage Pass</span>
      </span>
    </div>
  );
}

/** Empty state card with an optional action. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}): JSX.Element {
  return (
    <div className="bg-card-white rounded-md border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
      <Icon name="event_busy" className="text-headline-lg text-light-primary" />
      <h3 className="font-headline text-headline-sm text-light-on-surface">{title}</h3>
      <p className="font-body text-body-md text-light-on-surface-variant max-w-md">{description}</p>
      {action}
    </div>
  );
}

/** Accessible modal dialog. */
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}): JSX.Element {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-scrim/50 p-gutter-md">
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md">
        <Card className="p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="text-light-on-surface-variant hover:text-light-on-surface"
            >
              <Icon name="close" />
            </button>
          </div>
          {children}
        </Card>
      </div>
    </div>
  );
}

/** Circular loading spinner. */
export function Spinner({ label = 'Loading' }: { label?: string }): JSX.Element {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center gap-gutter-sm">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-light-outline-variant border-t-light-primary" />
      <span className="font-body text-body-md text-light-on-surface-variant">{label}</span>
    </span>
  );
}
