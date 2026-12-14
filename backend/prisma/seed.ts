import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';

const prisma = new PrismaClient();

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

/** Seeds sample events and, when configured, a demo customer and bookings. */
async function main(): Promise<void> {
  for (const event of DEMO_EVENTS) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  const demoValues = [
    env.DEMO_CUSTOMER_NAME,
    env.DEMO_CUSTOMER_EMAIL,
    env.DEMO_CUSTOMER_PASSWORD,
  ];
  const configuredValues = demoValues.filter(Boolean).length;
  if (configuredValues !== 0 && configuredValues !== demoValues.length) {
    throw new Error('Set all DEMO_CUSTOMER_* variables together, or leave them all unset.');
  }

  let bookingCount = 0;
  if (configuredValues === demoValues.length) {
    const email = env.DEMO_CUSTOMER_EMAIL!;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.role !== 'CUSTOMER') {
      throw new Error('The configured demo customer email belongs to a non-customer account.');
    }

    const customer = await prisma.user.upsert({
      where: { email },
      update: {
        name: env.DEMO_CUSTOMER_NAME!,
        passwordHash: await bcrypt.hash(env.DEMO_CUSTOMER_PASSWORD!, 10),
      },
      create: {
        name: env.DEMO_CUSTOMER_NAME!,
        email,
        passwordHash: await bcrypt.hash(env.DEMO_CUSTOMER_PASSWORD!, 10),
      },
    });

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
      bookingCount += 1;
    }
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded ${DEMO_EVENTS.length} demo events and ${bookingCount} bookings.`);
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
