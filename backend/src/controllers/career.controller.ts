import { Request, Response } from 'express';
import { parsePagination } from '../db/supabaseHelpers.js';
import { listAuditLogs } from '../services/audit.service.js';
import * as careerService from '../services/career.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listResumes = asyncHandler(async (req: Request, res: Response) => {
  const items = await careerService.listOwnResumes(req.auth!);
  sendSuccess(req, res, items);
});

export const uploadResume = asyncHandler(async (req: Request, res: Response) => {
  const created = await careerService.uploadResumeToStorage(req.auth!, req.file!, req.body);
  sendSuccess(req, res, created, 201);
});

export const getResumeDownloadUrl = asyncHandler(async (req: Request, res: Response) => {
  const signed = await careerService.getResumeSignedDownloadUrl(req.auth!, String(req.params.id));
  sendSuccess(req, res, signed);
});

export const deleteResume = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await careerService.deleteOwnResume(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const analyzeResumeJd = asyncHandler(async (req: Request, res: Response) => {
  const result = await careerService.analyzeResumeWithJobDescription(req.auth!, req.body);
  sendSuccess(req, res, result);
});

export const listApplications = asyncHandler(async (req: Request, res: Response) => {
  const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;
  const items = await careerService.listOwnApplications(req.auth!, stage);
  sendSuccess(req, res, items);
});

export const createApplication = asyncHandler(async (req: Request, res: Response) => {
  const created = await careerService.createApplication(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const updateApplication = asyncHandler(async (req: Request, res: Response) => {
  const updated = await careerService.updateOwnApplication(req.auth!, String(req.params.id), req.body);
  sendSuccess(req, res, updated);
});

export const deleteApplication = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await careerService.deleteOwnApplication(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const items = await careerService.listOwnNotifications(req.auth!);
  sendSuccess(req, res, items);
});

export const updateNotification = asyncHandler(async (req: Request, res: Response) => {
  const updated = await careerService.markNotificationRead(req.auth!, String(req.params.id), req.body.isRead);
  sendSuccess(req, res, updated);
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const updated = await careerService.updateUserRoleByAdmin(
    req.auth!,
    String(req.params.id),
    req.body.role,
    req.ip
  );
  sendSuccess(req, res, updated);
});

export const getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, offset } = parsePagination(req.query);
  const result = await listAuditLogs(limit, offset);
  sendSuccess(req, res, result.items, 200, { page, limit, total: result.total });
});
