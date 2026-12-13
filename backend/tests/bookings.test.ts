import { Role } from '@prisma/client';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createTestUser } from './helpers/auth';
import { disconnectDatabase, resetDatabase } from './helpers/db';

const futureDate = (daysFromNow: number): Date =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);

const pastDate = (daysAgo: number): Date =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

describe('Bookings & Cancellation API', () => {
  let userToken: string;
  let userId: string;
  let otherUserToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const user = await createTestUser({ role: Role.USER, email: 'buyer@test.com' });
    const other = await createTestUser({ role: Role.USER, email: 'other@test.com' });
    const admin = await createTestUser({ role: Role.ADMIN, email: 'admin@test.com' });

    userToken = user.token;
    userId = user.user.id;
    otherUserToken = other.token;
    adminToken = admin.token;
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seats, stores timestamp/status, and preserves price snapshot', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-01',
          name: 'Craft Conference',
          description: 'Annual conference',
          venue: 'Pune Hall',
          category: 'Technology',
          eventDate: futureDate(10),
          ticketPrice: '500.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId,
        eventId: event.id,
        quantity: 3,
        status: 'CONFIRMED',
      });
      expect(Number(res.body.booking.totalPrice)).toBe(1500);
      expect(res.body.booking.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(7);

      // Admin updates ticket price later -> historical booking totalPrice must remain 1500
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 900 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings).toHaveLength(1);
      expect(Number(myBookings.body.bookings[0].totalPrice)).toBe(1500);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-UNAUTH',
          name: 'Auth Required Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: futureDate(5),
          ticketPrice: '100.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app).post(`/api/events/${event.id}/book`).send({ quantity: 1 });
      expect(res.status).toBe(401);
    });

    it('rejects non-integer, zero, or negative quantities without modifying seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-QTY',
          name: 'Qty Validation Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: futureDate(5),
          ticketPrice: '100.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      for (const badQty of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ quantity: badQty });

        expect(res.status).toBe(400);
      }

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(10);
    });

    it('rejects booking more tickets than available without modifying seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-CAP',
          name: 'Limited Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: futureDate(5),
          ticketPrice: '200.00',
          totalSeats: 5,
          availableSeats: 2,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBe(409);

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(2);
    });

    it('rejects booking tickets for a past event', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BOOK-PAST',
          name: 'Past Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: pastDate(1),
          ticketPrice: '200.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(400);

      const unchanged = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchanged?.availableSeats).toBe(10);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-CONC',
          name: 'Hot Concert',
          description: '',
          venue: 'Stadium',
          category: 'Music',
          eventDate: futureDate(10),
          ticketPrice: '1000.00',
          totalSeats: 5,
          availableSeats: 5,
        },
      });

      // Fire 10 simultaneous requests for 2 tickets each (20 requested for only 5 seats)
      const requests = Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ quantity: 2 }),
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2); // 2 * 2 = 4 seats booked; 1 seat left
      expect(conflicts).toHaveLength(8);

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated?.availableSeats).toBe(1);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: event.id, status: 'CONFIRMED' },
      });
      const totalBooked = confirmedBookings.reduce((sum, b) => sum + b.quantity, 0);
      expect(totalBooked).toBe(4);
    });

    it('applies Group of 10 offer (pay for 8, get 2 free) and rejects quantities under 10', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'GRP-10',
          name: 'Craftsperson Engineering Summit',
          description: '',
          venue: 'Pune Hall',
          category: 'Technology',
          eventDate: futureDate(10),
          ticketPrice: '1499.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const invalidGroup = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 5, offerType: 'GROUP_10' });
      expect(invalidGroup.status).toBe(400);

      const okGroup = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 10, offerType: 'GROUP_10' });

      expect(okGroup.status).toBe(201);
      expect(okGroup.body.booking.quantity).toBe(10);
      expect(Number(okGroup.body.booking.totalPrice)).toBe(11992); // 8 * 1499 (2 free)

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated?.availableSeats).toBe(20);
    });

    it('applies 20% Student ID discount on engineering/tech events and rejects on non-tech events', async () => {
      const techEvent = await prisma.event.create({
        data: {
          eventCode: 'STU-TECH',
          name: 'Craftsperson Engineering Summit',
          description: '',
          venue: 'Pune Hall',
          category: 'Technology',
          eventDate: futureDate(10),
          ticketPrice: '1000.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const musicEvent = await prisma.event.create({
        data: {
          eventCode: 'STU-MUS',
          name: 'Indie Night',
          description: '',
          venue: 'Arena',
          category: 'Music',
          eventDate: futureDate(10),
          ticketPrice: '1000.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const techRes = await request(app)
        .post(`/api/events/${techEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 2, offerType: 'STUDENT_ID' });

      expect(techRes.status).toBe(201);
      expect(Number(techRes.body.booking.totalPrice)).toBe(1600); // 20% off 2000

      const musicRes = await request(app)
        .post(`/api/events/${musicEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1, offerType: 'STUDENT_ID' });

      expect(musicRes.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
    it('returns only the authenticated user bookings and restores seats on valid cancellation', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-01',
          name: 'Cancellable Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: futureDate(7),
          ticketPrice: '400.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 4 });
      const bookingId = bookRes.body.booking.id as string;

      // Other user sees empty bookings
      const otherBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherBookings.status).toBe(200);
      expect(otherBookings.body.bookings).toHaveLength(0);

      // Other user cannot cancel someone else's booking
      const forbiddenCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(forbiddenCancel.status).toBe(403);

      // Owner cancels successfully
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');
      expect(cancelRes.body.booking.cancelledAt).toBeDefined();

      // Seats restored
      const afterCancelEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterCancelEvent?.availableSeats).toBe(10);

      // Second cancellation attempt rejected
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(doubleCancel.status).toBe(409);

      const stillTenSeats = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stillTenSeats?.availableSeats).toBe(10);
    });

    it('rejects cancellation after the event has started', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'CANC-PAST',
          name: 'Started Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: pastDate(1),
          ticketPrice: '300.00',
          totalSeats: 10,
          availableSeats: 8,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: pastEvent.id,
          quantity: 2,
          unitPrice: '300.00',
          totalPrice: '600.00',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.availableSeats).toBe(8);
    });

    it('handles concurrent cancellations safely without double-restoring seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-CONC',
          name: 'Concurrent Cancel Event',
          description: '',
          venue: 'Hall',
          category: 'Tech',
          eventDate: futureDate(5),
          ticketPrice: '250.00',
          totalSeats: 10,
          availableSeats: 7,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          quantity: 3,
          unitPrice: '250.00',
          totalPrice: '750.00',
        },
      });

      const [r1, r2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([200, 409]);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(10);
    });
  });
});
