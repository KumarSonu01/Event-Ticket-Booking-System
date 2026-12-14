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
