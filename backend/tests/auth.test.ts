import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { disconnectDatabase, resetDatabase } from './helpers/db';

describe('Authentication API (/api/auth)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER, hashes the password, and returns a JWT', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sanket User',
        email: 'Sanket@Example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Sanket User',
        email: 'sanket@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();

      const stored = await prisma.user.findUnique({
        where: { email: 'sanket@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe('StrongPassword123!');
    });

    it('never allows privilege escalation to ADMIN via public registration', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'StrongPassword123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('CONFLICT');
    });

    it('rejects invalid input with 400 Bad Request', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Existing User',
        email: 'user@example.com',
        password: 'CorrectPassword123!',
      });
    });

    it('authenticates valid credentials and returns JWT and user profile', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'USER@example.com',
        password: 'CorrectPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        email: 'user@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'user@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'CorrectPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('allows demo123 username alias to sign in as demo123@eventhub.local', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Demo User',
        email: 'demo123@eventhub.local',
        password: 'pass@123',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'demo123',
        password: 'pass@123',
      });

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe('demo123@eventhub.local');
    });
  });
});
