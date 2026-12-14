/** Business constants shared across Stage Pass services. */
export const MAX_TICKETS_PER_BOOKING = 6;
export const MIN_AGE = 13;
export const MAX_AGE = 120;
export const MAX_AVATAR_BYTES = 300 * 1024;
export const ALLOWED_AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const EVENT_CATEGORIES = [
  'CONCERT',
  'COMEDY',
  'THEATRE',
  'SPORTS',
  'CONFERENCE',
  'FESTIVAL',
] as const;
export const EVENT_LAYOUTS = ['SEATED', 'STANDING'] as const;
export const EVENT_STATUSES = ['DRAFT', 'PUBLISHED', 'CANCELLED'] as const;
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/** Admin cookie and session policy. */
export const ADMIN_COOKIE_NAME = 'sp_admin';
export const ADMIN_SESSION_TTL_MS = 15 * 60 * 1000;

/** Login abuse policy: five failures, a 15-minute window and lock. */
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const MAX_LOGIN_FAILURES = 5;
export const LOGIN_LOCK_MESSAGE = 'Too many failed sign-in attempts. Please try again later.';

/** Header required on cookie-authenticated state-changing requests. */
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_HEADER_VALUE = 'XMLHttpRequest';
