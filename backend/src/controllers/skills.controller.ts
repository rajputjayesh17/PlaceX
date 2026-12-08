import { Request, Response } from 'express';
import * as skillsService from '../services/skills.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSkillCatalog = asyncHandler(async (req: Request, res: Response) => {
  const items = await skillsService.listSkillCatalog(req.auth!);
  sendSuccess(req, res, items);
});

export const createCatalogSkill = asyncHandler(async (req: Request, res: Response) => {
  const created = await skillsService.createSkillCatalogEntry(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const getMySkillEvidence = asyncHandler(async (req: Request, res: Response) => {
  const items = await skillsService.listOwnSkillEvidence(req.auth!);
  sendSuccess(req, res, items);
});

export const addSkillEvidence = asyncHandler(async (req: Request, res: Response) => {
  const created = await skillsService.createSkillEvidence(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const updateSkillEvidence = asyncHandler(async (req: Request, res: Response) => {
  const updated = await skillsService.updateOwnSkillEvidence(req.auth!, String(req.params.id), req.body);
  sendSuccess(req, res, updated);
});

export const removeSkillEvidence = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await skillsService.deleteOwnSkillEvidence(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const getMySkillIntelligence = asyncHandler(async (req: Request, res: Response) => {
  const report = await skillsService.getOwnSkillIntelligence(req.auth!, {
    role: typeof req.query.role === 'string' ? req.query.role : undefined,
    referenceDate: typeof req.query.referenceDate === 'string' ? req.query.referenceDate : undefined,
  });
  sendSuccess(req, res, report);
});

export const getScoringMethodology = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(req, res, skillsService.getIntelligenceMethodology());
});
