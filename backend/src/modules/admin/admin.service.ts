import { Prisma, type Event } from '@prisma/client';
import type { z } from 'zod';
import { prisma } from '../../db/prisma';
import { ApiError } from '../../common/errors';
import { validateImageDataUrl } from '../../common/utils/images';
import {
  findAllEvents,
  findEventByCode,
  findEventById,
} from '../events/event.repository';
import {
  toAdminFilters,
  type adminListQuerySchema,
  type createEventSchema,
  type updateEventSchema,
} from '../events/event.schemas';

type CreateEventInput = z.infer<typeof createEventSchema>;
type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** Validates an optional event image before it reaches the database. */
async function normalizeImage(imageDataUrl: string | null | undefined): Promise<string | null | undefined> {
  if (imageDataUrl === undefined) {
    return undefined;
  }
  if (imageDataUrl === null || imageDataUrl.trim() === '') {
    return null;
  }
  await validateImageDataUrl(imageDataUrl);
  return imageDataUrl;
}

function createData(input: CreateEventInput, imageDataUrl: string | null): Prisma.EventUncheckedCreateInput {
  return {
    eventCode: input.eventCode,
    name: input.name,
    headliner: input.headliner ?? null,
    venue: input.venue,
    description: input.description ?? null,
    category: input.category,
    layout: input.layout,
    dateTime: input.dateTime,
    priceCents: input.priceCents,
    seatsAvailable: input.seatsAvailable,
    status: input.status ?? 'DRAFT',
    imageDataUrl,
  };
}

function updateData(input: UpdateEventInput, imageDataUrl: string | null | undefined): Prisma.EventUncheckedUpdateInput {
  return {
    ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.headliner !== undefined ? { headliner: input.headliner } : {}),
    ...(input.venue !== undefined ? { venue: input.venue } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.layout !== undefined ? { layout: input.layout } : {}),
    ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
    ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
    ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(imageDataUrl !== undefined ? { imageDataUrl } : {}),
  };
}

/** Creates an event and its audit record after enforcing the unique code rule. */
export async function createEvent(
  input: CreateEventInput,
  adminId: string,
  ip: string,
): Promise<Event> {
  const existing = await findEventByCode(input.eventCode);
  if (existing) {
    throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with this code already exists.');
  }
  const imageDataUrl = await normalizeImage(input.imageDataUrl);

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({ data: createData(input, imageDataUrl ?? null) });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_CREATE', entityType: 'Event', entityId: event.id, ip },
    });
    return event;
  });
}

/** Replaces or partially updates an event, keeping event codes unique. */
export async function updateEvent(
  id: string,
  input: UpdateEventInput,
  adminId: string,
  ip: string,
): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }

  if (input.eventCode && input.eventCode !== event.eventCode) {
    const duplicate = await findEventByCode(input.eventCode);
    if (duplicate) {
      throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with this code already exists.');
    }
  }
  const imageDataUrl = await normalizeImage(input.imageDataUrl);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.event.update({ where: { id }, data: updateData(input, imageDataUrl) });
    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_UPDATE', entityType: 'Event', entityId: id, ip },
    });
    return updated;
  });
}

/** Reads a single event for the organiser console. */
export async function getEvent(id: string): Promise<Event> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }
  return event;
}

/**
 * Deletes an event. Events with confirmed bookings are soft-deleted: they are
 * archived and cancelled so ticket holders keep their booking history. Events
 * without confirmed bookings are removed along with any cancelled bookings.
 */
export async function deleteEvent(id: string, adminId: string, ip: string): Promise<void> {
  const event = await findEventById(id);
  if (!event) {
    throw ApiError.notFound('Event not found.');
  }

  await prisma.$transaction(async (tx) => {
    const confirmedCount = await tx.booking.count({
      where: { eventId: id, status: 'CONFIRMED' },
    });

    if (confirmedCount > 0) {
      await tx.event.update({
        where: { id },
        data: { archivedAt: new Date(), status: 'CANCELLED' },
      });
    } else {
      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
    }

    await tx.adminAuditLog.create({
      data: { adminId, action: 'EVENT_DELETE', entityType: 'Event', entityId: id, ip },
    });
  });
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

/** Lists every event (past and future) for the admin console. */
export function listAllEvents(query: z.infer<typeof adminListQuerySchema>): Promise<Event[]> {
  return findAllEvents(toAdminFilters(query));
}
