import { Prisma, type Booking, type Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { MAX_TICKETS_PER_BOOKING } from '../../common/constants';
import { hasStarted } from '../../common/utils/dates';

/** Booking joined with its event, as returned by the API. */
export type BookingWithEvent = Booking & { event: Event };

/** Public JSON shape for a booking. */
export interface BookingDto {
  id: string;
  reference: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: Booking['status'];
  cancelledAt: string | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    headliner: string | null;
    venue: string;
    description: string | null;
    category: Event['category'];
    layout: Event['layout'];
    dateTime: string;
    priceCents: number;
    seatsAvailable: number;
    imageDataUrl: string | null;
    status: Event['status'];
  };
}

/** Serialises a booking + event into the public DTO. */
export function toBookingDto(booking: BookingWithEvent): BookingDto {
  return {
    id: booking.id,
    reference: booking.reference,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPriceCents: booking.totalPriceCents,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      headliner: booking.event.headliner,
      venue: booking.event.venue,
      description: booking.event.description,
      category: booking.event.category,
      layout: booking.event.layout,
      dateTime: booking.event.dateTime.toISOString(),
      priceCents: booking.event.priceCents,
      seatsAvailable: booking.event.seatsAvailable,
      imageDataUrl: booking.event.imageDataUrl,
      status: booking.event.status,
    },
  };
}

/** Validates the raw `tickets` value, returning the domain-specific codes. */
export function parseTicketCount(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1) {
    throw new ApiError(400, 'INVALID_TICKET_COUNT', 'Tickets must be a whole number of at least 1.');
  }
  if (raw > MAX_TICKETS_PER_BOOKING) {
    throw new ApiError(
      400,
      'INVALID_TICKET_COUNT',
      `You can book at most ${MAX_TICKETS_PER_BOOKING} tickets per booking.`,
    );
  }
  return raw;
}

/** Generates a unique `TKT-0000` reference inside a transaction. */
async function generateReference(tx: Prisma.TransactionClient): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const reference = `TKT-${Math.floor(Math.random() * 10_000)
      .toString()
      .padStart(4, '0')}`;
    const existing = await tx.booking.findUnique({ where: { reference } });
    if (!existing) {
      return reference;
    }
  }
  throw new ApiError(500, 'INTERNAL_ERROR', 'Could not allocate a booking reference.');
}

/**
 * Books tickets for an event using a conditional decrement so concurrent
 * bookings can never oversell inventory.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  rawTickets: unknown,
): Promise<BookingDto> {
  const tickets = parseTicketCount(rawTickets);

  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw ApiError.notFound('Event not found.');
    }
    if (event.archivedAt) {
      throw new ApiError(409, 'EVENT_ARCHIVED', 'This event is no longer available for booking.');
    }
    if (event.status !== 'PUBLISHED') {
      throw new ApiError(409, 'EVENT_NOT_PUBLISHED', 'This event is not open for booking.');
    }
    if (hasStarted(event.dateTime)) {
      throw new ApiError(409, 'EVENT_STARTED', 'This event has already started.');
    }
    if (event.seatsAvailable < tickets) {
      throw new ApiError(409, 'INSUFFICIENT_SEATS', 'Not enough seats are available.');
    }

    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        archivedAt: null,
        status: 'PUBLISHED',
        seatsAvailable: { gte: tickets },
        dateTime: { gt: new Date() },
      },
      data: { seatsAvailable: { decrement: tickets } },
    });

    if (updated.count === 0) {
      const latest = await tx.event.findUnique({ where: { id: eventId } });
      if (!latest) {
        throw ApiError.notFound('Event not found.');
      }
      if (latest.archivedAt) {
        throw new ApiError(409, 'EVENT_ARCHIVED', 'This event is no longer available for booking.');
      }
      if (latest.status !== 'PUBLISHED') {
        throw new ApiError(409, 'EVENT_NOT_PUBLISHED', 'This event is not open for booking.');
      }
      if (hasStarted(latest.dateTime)) {
        throw new ApiError(409, 'EVENT_STARTED', 'This event has already started.');
      }
      throw new ApiError(409, 'INSUFFICIENT_SEATS', 'Not enough seats are available.');
    }

    const reference = await generateReference(tx);
    return tx.booking.create({
      data: {
        reference,
        userId,
        eventId,
        tickets,
        totalPriceCents: event.priceCents * tickets,
        status: 'CONFIRMED',
      },
      include: { event: true },
    });
  });

  return toBookingDto(booking);
}

/** Returns every booking belonging to a customer, newest first. */
export async function listMyBookings(userId: string): Promise<BookingDto[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
  return bookings.map(toBookingDto);
}

/**
 * Cancels a booking owned by the caller. The conditional status update makes
 * concurrent double-cancels safe: only one increments the seat inventory.
 */
export async function cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
  const booking = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
    if (!existing) {
      throw ApiError.notFound('Booking not found.');
    }
    if (existing.userId !== userId) {
      throw ApiError.forbidden('You can only cancel your own bookings.');
    }
    if (existing.status === 'CANCELLED') {
      throw new ApiError(409, 'ALREADY_CANCELLED', 'This booking has already been cancelled.');
    }
    if (hasStarted(existing.event.dateTime)) {
      throw new ApiError(409, 'EVENT_STARTED', 'This event has already started.');
    }

    const updated = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    if (updated.count === 0) {
      throw new ApiError(409, 'ALREADY_CANCELLED', 'This booking has already been cancelled.');
    }

    await tx.event.update({
      where: { id: existing.eventId },
      data: { seatsAvailable: { increment: existing.tickets } },
    });

    return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { event: true } });
  });

  return toBookingDto(booking);
}
