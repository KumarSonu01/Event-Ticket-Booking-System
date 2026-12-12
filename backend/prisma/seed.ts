import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY);
}

/** Seeds the admin account and six demo events. */
async function main(): Promise<void> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed the admin account.');
  }

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
  const admin = await prisma.user.upsert({
    where: { email: env.ADMIN_EMAIL },
    update: { passwordHash, role: 'ADMIN', name: env.ADMIN_NAME ?? 'Stage Pass Admin' },
    create: {
      name: env.ADMIN_NAME ?? 'Stage Pass Admin',
      email: env.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const demoEvents = [
    {
      eventCode: 'SP-100',
      name: 'Midnight Echoes',
      headliner: 'The Midnight Echoes',
      venue: 'Chakradharpur Arena',
      category: 'CONCERT' as const,
      layout: 'SEATED' as const,
      dateTime: daysFromNow(6),
      priceCents: 120_000,
      seatsAvailable: 41,
    },
    {
      eventCode: 'MB-201',
      name: 'Laughing Matter',
      headliner: 'Rajat Chauhan',
      venue: 'Chakradharpur Comedy Club',
      category: 'COMEDY' as const,
      layout: 'STANDING' as const,
      dateTime: daysFromNow(9),
      priceCents: 60_000,
      seatsAvailable: 120,
    },
    {
      eventCode: 'TC-310',
      name: 'Hamlet Reimagined',
      headliner: 'Chakradharpur Repertory',
      venue: 'Chakradharpur Theatre',
      category: 'THEATRE' as const,
      layout: 'SEATED' as const,
      dateTime: daysFromNow(14),
      priceCents: 80_000,
      seatsAvailable: 64,
    },
    {
      eventCode: 'FC-044',
      name: 'Founders Convergence',
      headliner: 'Builders of Bharat',
      venue: 'Chakradharpur Convention Centre',
      category: 'CONFERENCE' as const,
      layout: 'SEATED' as const,
      dateTime: daysFromNow(20),
      priceCents: 250_000,
      seatsAvailable: 88,
    },
    {
      eventCode: 'TH-205',
      name: 'A Midsummer Night',
      headliner: 'Open Air Company',
      venue: 'Chakradharpur Ampitheatre',
      category: 'THEATRE' as const,
      layout: 'STANDING' as const,
      dateTime: daysFromNow(27),
      priceCents: 45_000,
      seatsAvailable: 150,
    },
    {
      eventCode: 'CF-118',
      name: 'Winter Fiesta',
      headliner: 'DJ Aria & Friends',
      venue: 'Chakradharpur Fairgrounds',
      category: 'FESTIVAL' as const,
      layout: 'STANDING' as const,
      dateTime: daysFromNow(-3),
      priceCents: 70_000,
      seatsAvailable: 0,
    },
  ];

  for (const event of demoEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded admin ${admin.email} and ${demoEvents.length} demo events.`);
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
