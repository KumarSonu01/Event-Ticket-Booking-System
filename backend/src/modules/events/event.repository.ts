import { Prisma, type Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import type { SearchFilters } from './event.schemas';

/** Builds a Prisma `where` clause for upcoming published events matching the filters. */
export function buildUpcomingWhere(filters: SearchFilters, now: Date): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {
    dateTime: { gt: now },
    archivedAt: null,
    status: 'PUBLISHED',
  };

  if (filters.name) {
    where.OR = [
      { name: { contains: filters.name, mode: 'insensitive' } },
      { eventCode: { contains: filters.name, mode: 'insensitive' } },
    ];
  }
  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }
  if (filters.categories && filters.categories.length > 0) {
    where.category = { in: filters.categories };
  }
  if (filters.dateFrom || filters.dateToExclusive) {
    where.dateTime = {
      ...(where.dateTime as Prisma.DateTimeFilter | undefined),
      ...(filters.dateFrom ? { gte: filters.dateFrom } : {}),
      ...(filters.dateToExclusive ? { lt: filters.dateToExclusive } : {}),
    };
  }
  if (filters.minPriceCents !== undefined || filters.maxPriceCents !== undefined) {
    where.priceCents = {
      ...(filters.minPriceCents !== undefined ? { gte: filters.minPriceCents } : {}),
      ...(filters.maxPriceCents !== undefined ? { lte: filters.maxPriceCents } : {}),
    };
  }
  return where;
}

/** Builds a Prisma `where` clause for admin listing (past and upcoming). */
export function buildAdminWhere(filters: SearchFilters): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {};
  if (filters.name) {
    where.OR = [
      { name: { contains: filters.name, mode: 'insensitive' } },
      { eventCode: { contains: filters.name, mode: 'insensitive' } },
    ];
  }
  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }
  if (filters.categories && filters.categories.length > 0) {
    where.category = { in: filters.categories };
  }
  if (filters.statuses && filters.statuses.length > 0) {
    where.status = { in: filters.statuses };
  }
  if (filters.dateFrom || filters.dateToExclusive) {
    where.dateTime = {
      ...(filters.dateFrom ? { gte: filters.dateFrom } : {}),
      ...(filters.dateToExclusive ? { lt: filters.dateToExclusive } : {}),
    };
  }
  return where;
}

/** Lists upcoming published events ordered by soonest first. */
export function findUpcomingEvents(now: Date = new Date()): Promise<Event[]> {
  return prisma.event.findMany({
    where: { dateTime: { gt: now }, archivedAt: null, status: 'PUBLISHED' },
    orderBy: { dateTime: 'asc' },
  });
}

/** Searches upcoming events with the shared filter set. */
export function searchUpcomingEvents(filters: SearchFilters, now: Date = new Date()): Promise<Event[]> {
  return prisma.event.findMany({
    where: buildUpcomingWhere(filters, now),
    orderBy: { dateTime: 'asc' },
  });
}

/** Lists all events for the admin console, newest first. */
export function findAllEvents(filters: SearchFilters = {}): Promise<Event[]> {
  return prisma.event.findMany({
    where: buildAdminWhere(filters),
    orderBy: { dateTime: 'desc' },
  });
}

/** Finds one event by id. */
export function findEventById(id: string): Promise<Event | null> {
  return prisma.event.findUnique({ where: { id } });
}

/** Finds a published, unarchived event for public catalogue routes. */
export function findPublishedEventById(id: string): Promise<Event | null> {
  return prisma.event.findFirst({
    where: { id, status: 'PUBLISHED', archivedAt: null },
  });
}

/** Finds one event by its unique code. */
export function findEventByCode(eventCode: string): Promise<Event | null> {
  return prisma.event.findUnique({ where: { eventCode } });
}
