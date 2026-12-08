import { Request, Response } from 'express';
import { parsePagination } from '../db/supabaseHelpers.js';
import * as profileService from '../services/profile.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const profile = await profileService.getOwnProfile(req.auth!);
  sendSuccess(req, res, profile);
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const updated = await profileService.updateOwnProfile(req.auth!, req.body);
  sendSuccess(req, res, updated);
});

export const listCohortStudents = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, offset } = parsePagination(req.query);
  const result = await profileService.listStudentProfilesForStaff(req.auth!, offset, limit);
  sendSuccess(req, res, result.items, 200, { page, limit, total: result.total });
});

export const getEvidenceWallet = asyncHandler(async (req: Request, res: Response) => {
  const wallet = await profileService.getEvidenceWallet(req.auth!);
  sendSuccess(req, res, wallet);
});

export const listPlatforms = asyncHandler(async (req: Request, res: Response) => {
  const items = await profileService.listPlatformConnections(req.auth!);
  sendSuccess(req, res, items);
});

export const upsertPlatform = asyncHandler(async (req: Request, res: Response) => {
  const saved = await profileService.upsertPlatformConnection(req.auth!, req.body);
  sendSuccess(req, res, saved, 201);
});

export const listCertificates = asyncHandler(async (req: Request, res: Response) => {
  const items = await profileService.listCertificates(req.auth!);
  sendSuccess(req, res, items);
});

export const createCertificate = asyncHandler(async (req: Request, res: Response) => {
  const created = await profileService.createCertificate(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const uploadCertificateFile = asyncHandler(async (req: Request, res: Response) => {
  const created = await profileService.uploadCertificateWithFile(req.auth!, req.file!, req.body);
  sendSuccess(req, res, created, 201);
});

export const getCertificateDownloadUrl = asyncHandler(async (req: Request, res: Response) => {
  const signed = await profileService.getCertificateSignedDownloadUrl(req.auth!, String(req.params.id));
  sendSuccess(req, res, signed);
});

export const removeCertificate = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await profileService.deleteCertificate(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const items = await profileService.listProjects(req.auth!);
  sendSuccess(req, res, items);
});

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const created = await profileService.createProject(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const removeProject = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await profileService.deleteProject(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const listInternships = asyncHandler(async (req: Request, res: Response) => {
  const items = await profileService.listInternships(req.auth!);
  sendSuccess(req, res, items);
});

export const createInternship = asyncHandler(async (req: Request, res: Response) => {
  const created = await profileService.createInternship(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const removeInternship = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await profileService.deleteInternship(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});
