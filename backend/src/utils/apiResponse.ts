import { Request, Response } from 'express';
import { ApiSuccessResponse } from '../types/index.js';

export function sendSuccess<T>(
  req: Request,
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>
): void {
  const body: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: {
      requestId: req.requestId,
      ...(meta ?? {}),
    },
  };
  res.status(statusCode).json(body);
}
