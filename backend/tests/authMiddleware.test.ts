import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../src/middleware/auth';
import { signToken } from '../src/utils/jwt';
import { ForbiddenError, UnauthorizedError } from '../src/utils/errors';

describe('Auth & RBAC Middleware', () => {
  const mockRes = {} as Response;

  it('rejects requests without Bearer token with UnauthorizedError', () => {
    const req = { headers: {} } as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    authenticate(req, mockRes, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('rejects requests with invalid JWT with UnauthorizedError', () => {
    const req = { headers: { authorization: 'Bearer invalid.token.here' } } as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    authenticate(req, mockRes, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('attaches decoded user payload to req.user for valid JWT', () => {
    const token = signToken({ userId: 'user-123', role: Role.USER });
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    authenticate(req, mockRes, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ userId: 'user-123', role: Role.USER });
  });

  it('rejects USER role on ADMIN-only route with ForbiddenError', () => {
    const req = { user: { userId: 'user-123', role: Role.USER } } as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    authorize(Role.ADMIN)(req, mockRes, next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('allows ADMIN role on ADMIN-only route', () => {
    const req = { user: { userId: 'admin-1', role: Role.ADMIN } } as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    authorize(Role.ADMIN)(req, mockRes, next);

    expect(next).toHaveBeenCalledWith();
  });
});
