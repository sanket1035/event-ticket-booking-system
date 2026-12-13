import { Role } from '@prisma/client';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createTestUser } from './helpers/auth';
import { disconnectDatabase, resetDatabase } from './helpers/db';

const hoursFromNow = (hours: number): Date => new Date(Date.now() + hours * 60 * 60 * 1000);

describe('Cancellation Policy & Account Wallet API', () => {
  let userToken: string;
  let userId: string;

  beforeEach(async () => {
    await resetDatabase();
    const user = await createTestUser({ role: Role.USER, email: 'wallet@test.com' });
    userToken = user.token;
    userId = user.user.id;
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('refunds 30% within 24h, 50% within 48h (24-72h), and 80% over 72h into walletBalance', async () => {
    const e24 = await prisma.event.create({
      data: {
        eventCode: 'REF-24',
        name: 'Within 24h Event',
        description: '',
        venue: 'Hall',
        category: 'Tech',
        eventDate: hoursFromNow(12),
        ticketPrice: '1000.00',
        totalSeats: 10,
        availableSeats: 9,
      },
    });
    const e48 = await prisma.event.create({
      data: {
        eventCode: 'REF-48',
        name: 'Within 48h Event',
        description: '',
        venue: 'Hall',
        category: 'Tech',
        eventDate: hoursFromNow(48),
        ticketPrice: '1000.00',
        totalSeats: 10,
        availableSeats: 9,
      },
    });
    const e96 = await prisma.event.create({
      data: {
        eventCode: 'REF-96',
        name: 'Over 72h Event',
        description: '',
        venue: 'Hall',
        category: 'Tech',
        eventDate: hoursFromNow(96),
        ticketPrice: '1000.00',
        totalSeats: 10,
        availableSeats: 9,
      },
    });

    const [b24, b48, b96] = await Promise.all([
      prisma.booking.create({
        data: { userId, eventId: e24.id, quantity: 1, unitPrice: '1000.00', totalPrice: '1000.00' },
      }),
      prisma.booking.create({
        data: { userId, eventId: e48.id, quantity: 1, unitPrice: '1000.00', totalPrice: '1000.00' },
      }),
      prisma.booking.create({
        data: { userId, eventId: e96.id, quantity: 1, unitPrice: '1000.00', totalPrice: '1000.00' },
      }),
    ]);

    const c24 = await request(app)
      .post(`/api/bookings/${b24.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(c24.status).toBe(200);
    expect(Number(c24.body.booking.refundAmount)).toBe(300);
    expect(Number(c24.body.booking.cancellationFee)).toBe(700);

    const c48 = await request(app)
      .post(`/api/bookings/${b48.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(c48.status).toBe(200);
    expect(Number(c48.body.booking.refundAmount)).toBe(500);
    expect(Number(c48.body.booking.cancellationFee)).toBe(500);

    const c96 = await request(app)
      .post(`/api/bookings/${b96.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(c96.status).toBe(200);
    expect(Number(c96.body.booking.refundAmount)).toBe(800);
    expect(Number(c96.body.booking.cancellationFee)).toBe(200);

    // Total refunded = 300 + 500 + 800 = 1600
    const accountRes = await request(app)
      .get('/api/account/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(accountRes.status).toBe(200);
    expect(Number(accountRes.body.user.walletBalance)).toBe(1600);

    // Withdraw 600 -> 1000 remaining
    const withdrawOk = await request(app)
      .post('/api/account/withdraw')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 600 });
    expect(withdrawOk.status).toBe(200);
    expect(Number(withdrawOk.body.walletBalance)).toBe(1000);

    // Rejects withdrawing more than available balance
    const withdrawOver = await request(app)
      .post('/api/account/withdraw')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 1500 });
    expect(withdrawOver.status).toBe(409);
  });
});
