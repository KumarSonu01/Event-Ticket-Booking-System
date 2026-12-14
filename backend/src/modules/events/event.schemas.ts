import { z } from 'zod';
import { EVENT_CATEGORIES, EVENT_LAYOUTS, EVENT_STATUSES } from '../../common/constants';
import { parseDateOnlyToKolkataStart } from '../../common/utils/dates';

const categoryEnum = z.enum(EVENT_CATEGORIES);
const layoutEnum = z.enum(EVENT_LAYOUTS);
const statusEnum = z.enum(EVENT_STATUSES);

const isoDateTime = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date and time.')
  .transform((value) => new Date(value));

/** Schema for creating an event. */
export const createEventSchema = z
  .object({
    eventCode: z.string().trim().min(1, 'Event code is required.').max(40),
    name: z.string().trim().min(1, 'Event title is required.').max(200),
    headliner: z.string().trim().max(200).optional().nullable(),
    venue: z.string().trim().min(1, 'Venue is required.').max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    category: categoryEnum,
    layout: layoutEnum,
    dateTime: isoDateTime,
    priceCents: z.number().int('Price must be a whole number of paise.').min(0, 'Price cannot be negative.'),
    seatsAvailable: z.number().int('Seats must be a whole number.').min(0, 'Seats cannot be negative.'),
    status: statusEnum.optional(),
    imageDataUrl: z.string().trim().min(1, 'Image data is empty.').max(450_000).optional().nullable(),
  })
  .strict();

/** Schema for partially updating an event. */
export const updateEventSchema = createEventSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one event field must be provided.');

/** Schema for `POST /api/events/:id/add-seats`. */
export const addSeatsSchema = z
  .object({
    seats: z.number().int('Seats must be a whole number.').min(1, 'Seats must be at least 1.'),
  })
  .strict();

/** Schema for UUID event path parameters. */
export const eventIdParamsSchema = z.object({ id: z.string().uuid() }).strict();

const dateOnly = z.string().refine(
  (value) => parseDateOnlyToKolkataStart(value) !== null,
  'Use an ISO date in YYYY-MM-DD format.',
);

const priceRupees = z
  .string()
  .regex(/^\d+$/, 'Price must be a whole number of rupees.')
  .transform((value) => Number(value))
  .refine((value) => Number.isSafeInteger(value), 'Price is too large.');

const singleString = z.string();

/** Schema for `GET /api/events`: the list endpoint accepts no query string. */
export const listEventsQuerySchema = z.object({}).strict();

/** Parsed, normalised search criteria shared by customer and admin listing. */
export interface SearchFilters {
  name?: string;
  venue?: string;
  categories?: (typeof EVENT_CATEGORIES)[number][];
  statuses?: (typeof EVENT_STATUSES)[number][];
  dateFrom?: Date;
  dateToExclusive?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Schema for `GET /api/events/search` query parameters. */
export const searchQuerySchema = z
  .object({
    name: singleString.trim().min(1).max(200).optional(),
    venue: singleString.trim().min(1).max(200).optional(),
    category: singleString
      .transform((value) => value.split(',').map((part) => part.trim()).filter(Boolean))
      .pipe(z.array(categoryEnum).min(1, 'Choose at least one valid category.'))
      .optional(),
    dateFrom: dateOnly.optional(),
    dateTo: dateOnly.optional(),
    minPrice: priceRupees.optional(),
    maxPrice: priceRupees.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.dateFrom && value.dateTo && value.dateFrom > value.dateTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateTo'],
        message: 'The end date must be on or after the start date.',
      });
    }
    if (
      value.minPrice !== undefined &&
      value.maxPrice !== undefined &&
      value.minPrice > value.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPrice'],
        message: 'Maximum price must be greater than or equal to minimum price.',
      });
    }
  });

/** Schema for admin listing filters (`name`, `venue`, `category`, `status`, dates). */
export const adminListQuerySchema = z
  .object({
    name: singleString.trim().min(1).max(200).optional(),
    venue: singleString.trim().min(1).max(200).optional(),
    category: singleString
      .transform((value) => value.split(',').map((part) => part.trim()).filter(Boolean))
      .pipe(z.array(categoryEnum).min(1, 'Choose at least one valid category.'))
      .optional(),
    status: singleString
      .transform((value) => value.split(',').map((part) => part.trim()).filter(Boolean))
      .pipe(z.array(statusEnum).min(1, 'Choose at least one valid status.'))
      .optional(),
    dateFrom: dateOnly.optional(),
    dateTo: dateOnly.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.dateFrom && value.dateTo && value.dateFrom > value.dateTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateTo'],
        message: 'The end date must be on or after the start date.',
      });
    }
  });

/** Converts validated search query data into repository filters. */
export function toSearchFilters(query: z.infer<typeof searchQuerySchema>): SearchFilters {
  const filters: SearchFilters = {};
  if (query.name) filters.name = query.name;
  if (query.venue) filters.venue = query.venue;
  if (query.category) filters.categories = query.category;
  if (query.dateFrom) filters.dateFrom = parseDateOnlyToKolkataStart(query.dateFrom) ?? undefined;
  if (query.dateTo) {
    const start = parseDateOnlyToKolkataStart(query.dateTo);
    if (start) filters.dateToExclusive = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }
  if (query.minPrice !== undefined) filters.minPriceCents = query.minPrice * 100;
  if (query.maxPrice !== undefined) filters.maxPriceCents = query.maxPrice * 100;
  return filters;
}

/** Converts validated admin list query data into repository filters. */
export function toAdminFilters(query: z.infer<typeof adminListQuerySchema>): SearchFilters {
  const filters: SearchFilters = {};
  if (query.name) filters.name = query.name;
  if (query.venue) filters.venue = query.venue;
  if (query.category) filters.categories = query.category;
  if (query.status) filters.statuses = query.status;
  if (query.dateFrom) filters.dateFrom = parseDateOnlyToKolkataStart(query.dateFrom) ?? undefined;
  if (query.dateTo) {
    const start = parseDateOnlyToKolkataStart(query.dateTo);
    if (start) filters.dateToExclusive = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }
  return filters;
}
