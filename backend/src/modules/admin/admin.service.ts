import { Prisma, type Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import {
  findAllEvents,
  findEventByCode,
  findEventById,
} from '../events/event.repository';
import { toAdminFilters, type adminListQuerySchema } from '../events/event.schemas';
import type { z } from 'zod';

/** Creates an event and audit record after enforcing the unique event-code rule. */
export async function createEvent(
  input: Parameters<typeof prisma.event.create>[0]['data'],
  adminId: string,
  ip: string,
): Promise<Event> {
  const existing = await findEventByCode(String(input.eventCode));
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with this code already exists.');
  }
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({ data: input });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_CREATE', entityType: 'Event', entityId: event.id, ip },
    });
    return event;
  });
}

/** Partially updates an event, keeping event codes unique. */
export async function updateEvent(
  id: string,
  input: Parameters<typeof prisma.event.update>[0]['data'],
  adminId: string,
  ip: string,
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

  return prisma.$transaction(async (tx) => {
    const updated = await tx.event.update({ where: { id }, data: input });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_UPDATE', entityType: 'Event', entityId: id, ip },
    });
    return updated;
  });
}

/**
 * Deletes an event. Events with confirmed bookings are protected with
 * `409 EVENT_HAS_BOOKINGS`; cancelled bookings are removed with the event.
 */
export async function deleteEvent(id: string, adminId: string, ip: string): Promise<void> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }

  try {
    await prisma.$transaction(async (tx) => {
      const confirmedCount = await tx.booking.count({
        where: { eventId: id, status: 'CONFIRMED' },
      });
      if (confirmedCount > 0) {
        throw new ApiError(
          409,
          'EVENT_HAS_BOOKINGS',
          'This event has confirmed bookings and cannot be deleted.',
        );
      }

      await tx.booking.deleteMany({ where: { eventId: id, status: 'CANCELLED' } });
      await tx.event.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: { adminId, action: 'EVENT_DELETE', entityType: 'Event', entityId: id, ip },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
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
    }
    throw error;
  }
}

/** Adds seats to an event's inventory. */
export async function addSeats(
  id: string,
  seats: number,
  adminId: string,
  ip: string,
): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }
  return prisma.$transaction(async (tx) => {
    const updated = await tx.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_ADD_SEATS', entityType: 'Event', entityId: id, ip },
    });
    return updated;
  });
}

/** Archives an event without changing its existing bookings. */
export async function archiveEvent(id: string, adminId: string, ip: string): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }
  if (event.archivedAt) {
    throw new ApiError(409, 'EVENT_ARCHIVED', 'This event has already been archived.');
  }

  return prisma.$transaction(async (tx) => {
    const archived = await tx.event.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_ARCHIVE', entityType: 'Event', entityId: id, ip },
    });
    return archived;
  });
}

/** Lists all events (past and future) for the admin console. */
export function listAllEvents(query: z.infer<typeof adminListQuerySchema>): Promise<Event[]> {
  return findAllEvents(toAdminFilters(query));
}
