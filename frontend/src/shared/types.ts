/** Roles supported by Stage Pass. */
export type Role = 'CUSTOMER' | 'ADMIN';

/** Event layout determines the booking experience. */
export type EventLayout = 'SEATED' | 'STANDING';

/** Publication state controlled by the organiser console. */
export type EventPublicationStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';

/** Event categories stored by the API. */
export type EventCategory =
  | 'CONCERT'
  | 'COMEDY'
  | 'THEATRE'
  | 'SPORTS'
  | 'CONFERENCE'
  | 'FESTIVAL';

/** Public user shape returned by the API. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  age: number | null;
  avatarDataUrl: string | null;
  createdAt: string;
}

/** Event shape returned by the API. */
export interface Event {
  id: string;
  eventCode: string;
  name: string;
  headliner: string | null;
  venue: string;
  description: string | null;
  category: EventCategory;
  layout: EventLayout;
  dateTime: string;
  priceCents: number;
  seatsAvailable: number;
  imageDataUrl: string | null;
  status: EventPublicationStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Booking status. */
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/** Booking with its embedded event summary. */
export interface Booking {
  id: string;
  reference: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    headliner: string | null;
    venue: string;
    description: string | null;
    category: EventCategory;
    layout: EventLayout;
    dateTime: string;
    priceCents: number;
    seatsAvailable: number;
    imageDataUrl: string | null;
    status: EventPublicationStatus;
  };
}

/** Auth response from register/login. */
export interface AuthResponse {
  token: string;
  user: User;
}

/** Field-level validation detail. */
export interface ApiFieldDetail {
  field: string;
  message: string;
}

/** Error payload returned by the API. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiFieldDetail[];
  };
}

/** List envelope used by event and booking collections. */
export interface ListResponse<T> {
  items: T[];
  count: number;
}

/** Search filters accepted by the events search endpoint. */
export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}
