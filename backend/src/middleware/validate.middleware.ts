import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from '../errors/AppError.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(
        AppError.badRequest(
          'Request body validation failed',
          parsed.error.flatten(),
          'VALIDATION_ERROR'
        )
      );
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(
        AppError.badRequest(
          'Query parameter validation failed',
          parsed.error.flatten(),
          'VALIDATION_ERROR'
        )
      );
      return;
    }
    req.query = parsed.data as unknown as Request['query'];
    next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      next(
        AppError.badRequest(
          'Route parameter validation failed',
          parsed.error.flatten(),
          'VALIDATION_ERROR'
        )
      );
      return;
    }
    req.params = parsed.data as unknown as Request['params'];
    next();
  };
}
