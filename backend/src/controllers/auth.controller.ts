import { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerStudent(req.body, req.ip);
  sendSuccess(req, res, result, 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithPassword(req.body.email, req.body.password, req.ip);
  sendSuccess(req, res, result, 200);
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const session = await authService.refreshAuthSession(req.body.refreshToken);
  sendSuccess(req, res, { session }, 200);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.logoutSession(req.auth!, req.ip);
  sendSuccess(req, res, result, 200);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordRecovery(req.body.email, req.body.redirectTo);
  sendSuccess(req, res, result, 200);
});

export const updatePassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.updateAuthenticatedPassword(req.auth!, req.body.newPassword);
  sendSuccess(req, res, result, 200);
});

export const getSession = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(req, res, {
    user: {
      id: req.auth!.id,
      email: req.auth!.email,
      role: req.auth!.role,
    },
  });
});
