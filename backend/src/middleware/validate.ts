import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { BadRequestError } from '../utils/errors';

type RequestTarget = 'body' | 'query' | 'params';

export function validateRequest<T>(schema: ZodSchema<T>, target: RequestTarget = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(new BadRequestError('Validation failed', result.error.flatten().fieldErrors));
      return;
    }
    req[target] = result.data as Request[typeof target];
    next();
  };
}
