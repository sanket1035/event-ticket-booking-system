import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const seedEnvCandidates = [
  path.resolve(process.cwd(), '.env.local'),
  path.resolve(process.cwd(), '../.env.local'),
  path.resolve(__dirname, '../../.env.local'),
  path.resolve(__dirname, '../../../.env.local'),
];
const rootEnvLocal = seedEnvCandidates.find((p) => fs.existsSync(p));
if (rootEnvLocal) {
  dotenv.config({ path: rootEnvLocal, override: true });
}

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventhub.local').toLowerCase();
  const adminName = process.env.ADMIN_NAME || 'System Admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const demoPasswordHash = await bcrypt.hash('pass@123', 10);
  await prisma.user.upsert({
    where: { email: 'demo123@eventhub.local' },
    update: { passwordHash: demoPasswordHash },
    create: {
      name: 'Demo User (demo123)',
      email: 'demo123@eventhub.local',
      passwordHash: demoPasswordHash,
      role: Role.USER,
    },
  });

  const existingEvents = await prisma.event.count();
  if (existingEvents === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'EVT-CONF-2027',
          name: 'Craftsperson Engineering Summit',
          description: 'A full-day conference on TDD, clean architecture, and distributed systems.',
          venue: 'Pune Convention Center',
          category: 'Technology',
          eventDate: new Date(now + 14 * dayMs),
          ticketPrice: '1499.00',
          totalSeats: 120,
          availableSeats: 120,
        },
        {
          eventCode: 'EVT-MUS-2027',
          name: 'Indie Acoustic Night',
          description: 'Live acoustic performances by independent bands under the open sky.',
          venue: 'Bangalore Amphitheatre',
          category: 'Music',
          eventDate: new Date(now + 21 * dayMs),
          ticketPrice: '799.00',
          totalSeats: 80,
          availableSeats: 80,
        },
        {
          eventCode: 'EVT-WORK-2027',
          name: 'PostgreSQL Concurrency Workshop',
          description: 'Hands-on workshop covering locks, isolation levels, and zero-oversell booking.',
          venue: 'Mumbai Tech Hub',
          category: 'Workshop',
          eventDate: new Date(now + 30 * dayMs),
          ticketPrice: '999.00',
          totalSeats: 40,
          availableSeats: 40,
        },
      ],
    });
  }

  console.log(`Seed completed. Admin account ready: ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
