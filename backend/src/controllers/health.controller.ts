import { Request, Response } from 'express';
import { checkSystemHealth } from '../services/health.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHealth = asyncHandler(async (req: Request, res: Response) => {
  const report = await checkSystemHealth();
  sendSuccess(req, res, report, 200);
});
