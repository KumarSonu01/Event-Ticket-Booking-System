import type { Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import {
  findAllEvents,
  findEventByCode,
  findEventById,
} from '../events/event.repository';
import { toAdminFilters, type adminListQuerySchema } from '../events/event.schemas';
import type { z } from 'zod';

/** Creates an event after enforcing the unique event-code rule. */
export async function createEvent(input: Parameters<typeof prisma.event.create>[0]['data']): Promise<Event> {
  const existing = await findEventByCode(String(input.eventCode));
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with this code already exists.');
  }
  return prisma.event.create({ data: input });
}

/** Partially updates an event, keeping event codes unique. */
export async function updateEvent(
  id: string,
  input: Parameters<typeof prisma.event.update>[0]['data'],
): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }

  if (input.eventCode && input.eventCode !== event.eventCode) {
    const duplicate = await findEventByCode(String(input.eventCode));
    if (duplicate) {
      throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with this code already exists.');
    }
  }

  return prisma.event.update({ where: { id }, data: input });
}

/**
 * Deletes an event. Events with confirmed bookings are protected with
 * `409 EVENT_HAS_BOOKINGS`; cancelled bookings are removed with the event.
 */
export async function deleteEvent(id: string): Promise<void> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }

  const confirmedCount = await prisma.booking.count({
    where: { eventId: id, status: 'CONFIRMED' },
  });
  if (confirmedCount > 0) {
    throw new ApiError(
      409,
      'EVENT_HAS_BOOKINGS',
      'This event has confirmed bookings and cannot be deleted.',
    );
  }

  await prisma.$transaction([
    prisma.booking.deleteMany({ where: { eventId: id, status: 'CANCELLED' } }),
    prisma.event.delete({ where: { id } }),
  ]);
}

/** Adds seats to an event's inventory. */
export async function addSeats(id: string, seats: number): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }
  return prisma.event.update({
    where: { id },
    data: { seatsAvailable: { increment: seats } },
  });
}

/** Lists all events (past and future) for the admin console. */
export function listAllEvents(query: z.infer<typeof adminListQuerySchema>): Promise<Event[]> {
  return findAllEvents(toAdminFilters(query));
}
