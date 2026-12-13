import { Role } from '@prisma/client';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { createTestUser } from './helpers/auth';
import { disconnectDatabase, resetDatabase } from './helpers/db';

const futureDate = (daysFromNow: number): string =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Events API (/api/events)', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await createTestUser({ role: Role.ADMIN, email: 'admin@events.test' });
    const regularUser = await createTestUser({ role: Role.USER, email: 'user@events.test' });
    adminToken = admin.token;
    userToken = regularUser.token;
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/events', () => {
    const validEventPayload = {
      eventCode: 'TECH-2027-01',
      name: 'TypeScript Craft Summit',
      description: 'Deep dive into clean code and TDD.',
      venue: 'Pune Convention Hall',
      category: 'Technology',
      eventDate: futureDate(15),
      ticketPrice: 1200,
      totalSeats: 100,
    };

    it('rejects unauthenticated creation with 401', async () => {
      const res = await request(app).post('/api/events').send(validEventPayload);
      expect(res.status).toBe(401);
    });

    it('rejects non-admin USER creation with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEventPayload);

      expect(res.status).toBe(403);
    });

    it('allows ADMIN to create an event and sets availableSeats equal to totalSeats', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'TECH-2027-01',
        name: 'TypeScript Craft Summit',
        venue: 'Pune Convention Hall',
        category: 'Technology',
        totalSeats: 100,
        availableSeats: 100,
      });
      expect(Number(res.body.event.ticketPrice)).toBe(1200);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, name: 'Duplicate Code Event' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('rejects non-integer or non-positive totalSeats and negative ticketPrice', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, totalSeats: 0, ticketPrice: -50 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/:id', () => {
    it('lists only upcoming events sorted by date by default', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Event',
            description: 'Already ended',
            venue: 'Old Hall',
            category: 'Music',
            eventDate: new Date(pastDate(5)),
            ticketPrice: '500.00',
            totalSeats: 50,
            availableSeats: 50,
          },
          {
            eventCode: 'UP-02',
            name: 'Later Event',
            description: 'In 20 days',
            venue: 'Arena B',
            category: 'Music',
            eventDate: new Date(futureDate(20)),
            ticketPrice: '750.00',
            totalSeats: 50,
            availableSeats: 50,
          },
          {
            eventCode: 'UP-01',
            name: 'Sooner Event',
            description: 'In 5 days',
            venue: 'Arena A',
            category: 'Technology',
            eventDate: new Date(futureDate(5)),
            ticketPrice: '300.00',
            totalSeats: 50,
            availableSeats: 50,
          },
        ],
      });

      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'UP-01',
        'UP-02',
      ]);

      const allRes = await request(app).get('/api/events?includePast=true');
      expect(allRes.status).toBe(200);
      expect(allRes.body.events).toHaveLength(3);
    });

    it('returns event details by id or 404 when missing', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'DET-01',
          name: 'Detailed Event',
          description: 'Full description',
          venue: 'Delhi Hub',
          category: 'Workshop',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '600.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const okRes = await request(app).get(`/api/events/${created.id}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.eventCode).toBe('DET-01');

      const missingRes = await request(app).get('/api/events/00000000-0000-0000-0000-000000000000');
      expect(missingRes.status).toBe(404);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRC-01',
            name: 'Node.js Backend Workshop',
            description: 'Express and Prisma deep dive',
            venue: 'Pune Tech Park',
            category: 'Technology',
            eventDate: new Date(futureDate(10)),
            ticketPrice: '500.00',
            totalSeats: 50,
            availableSeats: 50,
          },
          {
            eventCode: 'SRC-02',
            name: 'Jazz Fusion Live',
            description: 'Evening concert',
            venue: 'Mumbai Opera House',
            category: 'Music',
            eventDate: new Date(futureDate(25)),
            ticketPrice: '1500.00',
            totalSeats: 100,
            availableSeats: 100,
          },
          {
            eventCode: 'SRC-03',
            name: 'React Testing Clinic',
            description: 'Vitest and RTL',
            venue: 'Pune Innovation Center',
            category: 'Technology',
            eventDate: new Date(futureDate(40)),
            ticketPrice: '900.00',
            totalSeats: 40,
            availableSeats: 40,
          },
        ],
      });
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byCategoryAndVenue = await request(app)
        .get('/api/events/search')
        .query({ category: 'technology', venue: 'pune' });

      expect(byCategoryAndVenue.status).toBe(200);
      expect(byCategoryAndVenue.body.events).toHaveLength(2);

      const byNameAndPrice = await request(app)
        .get('/api/events/search')
        .query({ name: 'react', minPrice: 800, maxPrice: 1000 });

      expect(byNameAndPrice.status).toBe(200);
      expect(byNameAndPrice.body.events).toHaveLength(1);
      expect(byNameAndPrice.body.events[0].eventCode).toBe('SRC-03');

      const byDateRange = await request(app)
        .get('/api/events/search')
        .query({ startDate: futureDate(15), endDate: futureDate(30) });

      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('SRC-02');
    });

    it('rejects invalid price range where minPrice > maxPrice', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 2000, maxPrice: 500 });

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details, preserves own eventCode, and rejects duplicate eventCode', async () => {
      const first = await prisma.event.create({
        data: {
          eventCode: 'CODE-A',
          name: 'Event A',
          description: 'Desc A',
          venue: 'Venue A',
          category: 'Tech',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '400.00',
          totalSeats: 50,
          availableSeats: 40, // 10 seats already booked
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'CODE-B',
          name: 'Event B',
          description: 'Desc B',
          venue: 'Venue B',
          category: 'Music',
          eventDate: new Date(futureDate(12)),
          ticketPrice: '600.00',
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      // Rejects colliding eventCode
      const dupRes = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-B' });
      expect(dupRes.status).toBe(409);

      // Rejects reducing totalSeats below already-booked (10)
      const invalidSeatsRes = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 5 });
      expect(invalidSeatsRes.status).toBe(400);

      // Updates valid fields and adjusts availableSeats proportionally
      const okRes = await request(app)
        .put(`/api/events/${first.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A', name: 'Event A Updated', totalSeats: 70 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Event A Updated');
      expect(okRes.body.event.totalSeats).toBe(70);
      expect(okRes.body.event.availableSeats).toBe(60);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and rejects invalid quantities or USER role', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'SEAT-01',
          name: 'Seat Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Tech',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '500.00',
          totalSeats: 20,
          availableSeats: 15,
        },
      });

      const userForbidden = await request(app)
        .post(`/api/events/${created.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(userForbidden.status).toBe(403);

      const badQty = await request(app)
        .post(`/api/events/${created.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badQty.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${created.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.event.totalSeats).toBe(30);
      expect(okRes.body.event.availableSeats).toBe(25);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event with no bookings and blocks deleting an event with bookings', async () => {
      const deletable = await prisma.event.create({
        data: {
          eventCode: 'DEL-01',
          name: 'Deletable Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Tech',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '500.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const userForbidden = await request(app)
        .delete(`/api/events/${deletable.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userForbidden.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${deletable.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);

      // Event with booking cannot be deleted
      const { user } = await createTestUser({ email: 'booker@events.test' });
      const withBooking = await prisma.event.create({
        data: {
          eventCode: 'DEL-02',
          name: 'Booked Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Tech',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '500.00',
          totalSeats: 20,
          availableSeats: 18,
        },
      });
      await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: withBooking.id,
          quantity: 2,
          unitPrice: '500.00',
          totalPrice: '1000.00',
        },
      });

      const conflict = await request(app)
        .delete(`/api/events/${withBooking.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(conflict.status).toBe(409);
    });
  });
});
