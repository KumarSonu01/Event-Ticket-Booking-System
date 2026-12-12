import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';

const prisma = new PrismaClient();

/** Demo customer that owns the sample bookings. */
const DEMO_CUSTOMER = {
  name: 'Aarav Sharma',
  email: 'aarav.sharma@stagepass.in',
  password: 'StagePass123!',
  age: 26,
};

/** Reference events mirrored from the Stitch design screens. */
const DEMO_EVENTS = [
  {
    eventCode: 'SP-100',
    name: 'Laugh Riot: Stand-up Night',
    headliner: 'Arjun Mehta',
    venue: 'Old Town Theatre',
    category: 'COMEDY' as const,
    layout: 'SEATED' as const,
    dateTime: new Date('2026-12-19T19:30:00+05:30'),
    priceCents: 45_000,
    seatsAvailable: 41,
  },
  {
    eventCode: 'MB-201',
    name: 'Monsoon Beats Live',
    headliner: 'The Ragas',
    venue: 'Riverside Lawn',
    category: 'CONCERT' as const,
    layout: 'STANDING' as const,
    dateTime: new Date('2026-12-20T18:30:00+05:30'),
    priceCents: 120_000,
    seatsAvailable: 120,
  },
  {
    eventCode: 'TC-310',
    name: 'Tech Summit 2027',
    headliner: 'Priya Nair & Panel',
    venue: 'Civic Expo Hall',
    category: 'CONFERENCE' as const,
    layout: 'SEATED' as const,
    dateTime: new Date('2027-01-14T09:00:00+05:30'),
    priceCents: 60_000,
    seatsAvailable: 0,
  },
  {
    eventCode: 'FC-044',
    name: 'Derby Night Football',
    headliner: 'Jharkhand United vs Steel FC',
    venue: 'Municipal Stadium',
    category: 'SPORTS' as const,
    layout: 'SEATED' as const,
    dateTime: new Date('2026-12-05T19:30:00+05:30'),
    priceCents: 50_000,
    seatsAvailable: 0,
  },
  {
    eventCode: 'TH-205',
    name: 'Shadows of the Banyan',
    headliner: 'Directed by Meera Sen',
    venue: 'Old Town Theatre',
    category: 'THEATRE' as const,
    layout: 'SEATED' as const,
    dateTime: new Date('2026-12-25T19:00:00+05:30'),
    priceCents: 55_000,
    seatsAvailable: 64,
  },
  {
    eventCode: 'CF-118',
    name: 'Winter Lantern Cultural Fair',
    headliner: 'Civic Arts Guild',
    venue: 'Riverside Lawn',
    category: 'FESTIVAL' as const,
    layout: 'STANDING' as const,
    dateTime: new Date('2026-12-26T16:00:00+05:30'),
    priceCents: 30_000,
    seatsAvailable: 150,
  },
];

/** Sample bookings used by screenshots and the demo account. */
const DEMO_BOOKINGS = [
  { reference: 'TKT-8842', eventCode: 'SP-100', tickets: 2 },
  { reference: 'TKT-8910', eventCode: 'MB-201', tickets: 2 },
  { reference: 'TKT-7410', eventCode: 'FC-044', tickets: 1 },
];

/** Seeds the admin, the demo customer, six events and three sample bookings. */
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

  const customer = await prisma.user.upsert({
    where: { email: DEMO_CUSTOMER.email },
    update: {
      name: DEMO_CUSTOMER.name,
      age: DEMO_CUSTOMER.age,
      passwordHash: await bcrypt.hash(DEMO_CUSTOMER.password, 10),
    },
    create: {
      name: DEMO_CUSTOMER.name,
      email: DEMO_CUSTOMER.email,
      age: DEMO_CUSTOMER.age,
      passwordHash: await bcrypt.hash(DEMO_CUSTOMER.password, 10),
    },
  });

  for (const event of DEMO_EVENTS) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  for (const booking of DEMO_BOOKINGS) {
    const event = await prisma.event.findUnique({ where: { eventCode: booking.eventCode } });
    if (!event) continue;
    await prisma.booking.upsert({
      where: { reference: booking.reference },
      update: {
        userId: customer.id,
        eventId: event.id,
        tickets: booking.tickets,
        totalPriceCents: event.priceCents * booking.tickets,
        status: 'CONFIRMED',
        cancelledAt: null,
      },
      create: {
        reference: booking.reference,
        userId: customer.id,
        eventId: event.id,
        tickets: booking.tickets,
        totalPriceCents: event.priceCents * booking.tickets,
        status: 'CONFIRMED',
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(
    `Seeded admin ${admin.email}, customer ${customer.email} and ${DEMO_EVENTS.length} demo events.`,
  );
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
