import { prisma } from '../../src/config/prisma';

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE;',
  );
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
