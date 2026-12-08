import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { log } from '../config/logger.js';
import { AppError } from '../errors/AppError.js';
import { ApiErrorResponse } from '../types/index.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred.';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Input validation failed.';
    details = err.flatten();
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Uploaded file exceeds maximum allowed size (${Math.round(env.MAX_RESUME_SIZE_BYTES / (1024 * 1024))} MB).`
        : err.message;
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON payload.';
  } else if (err instanceof Error) {
    message = env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
  }

  if (statusCode >= 500) {
    log('error', message, {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      code,
      stack: err instanceof Error && env.NODE_ENV !== 'production' ? err.stack : undefined,
    });
  }

  const response: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      requestId: req.requestId,
    },
  };

  res.status(statusCode).json(response);
}
