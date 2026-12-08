import { Request, Response } from 'express';
import * as learningService from '../services/learning.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSessions = asyncHandler(async (req: Request, res: Response) => {
  const items = await learningService.listActivitySessions(req.auth!);
  sendSuccess(req, res, items);
});

export const createSession = asyncHandler(async (req: Request, res: Response) => {
  const created = await learningService.createActivitySession(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const syncExtensionSessions = asyncHandler(async (req: Request, res: Response) => {
  const result = await learningService.syncExtensionSessions(
    req.auth!,
    req.body.sessions,
    req.body.dailyGoalMinutes
  );
  sendSuccess(req, res, result, 201);
});

export const clearSessions = asyncHandler(async (req: Request, res: Response) => {
  const source =
    req.query.source === 'extension' || req.query.source === 'manual' ? req.query.source : undefined;
  const result = await learningService.clearActivitySessions(req.auth!, source);
  sendSuccess(req, res, result, 200);
});

export const getAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const analytics = await learningService.getLearningAnalytics(req.auth!);
  sendSuccess(req, res, analytics, 200);
});

export const removeSession = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await learningService.deleteActivitySession(req.auth!, String(req.params.id));
  sendSuccess(req, res, deleted);
});

export const listResources = asyncHandler(async (req: Request, res: Response) => {
  const items = await learningService.listLearningResources(req.auth!);
  sendSuccess(req, res, items);
});

export const createResource = asyncHandler(async (req: Request, res: Response) => {
  const created = await learningService.createLearningResource(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const listPlans = asyncHandler(async (req: Request, res: Response) => {
  const items = await learningService.listLearningPlans(req.auth!);
  sendSuccess(req, res, items);
});

export const createPlan = asyncHandler(async (req: Request, res: Response) => {
  const created = await learningService.createLearningPlan(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const created = await learningService.createLearningTask(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const updated = await learningService.updateLearningTask(req.auth!, String(req.params.id), req.body);
  sendSuccess(req, res, updated);
});

export const getCourseRecommendations = asyncHandler(async (req: Request, res: Response) => {
  const targetCompany = typeof req.query.targetCompany === 'string' ? req.query.targetCompany : undefined;
  const items = await learningService.getPersonalizedCourseRecommendations(req.auth!, targetCompany);
  sendSuccess(req, res, items);
});

export const buildAdaptivePlan = asyncHandler(async (req: Request, res: Response) => {
  const plan = await learningService.createOrGenerateAdaptivePlan(req.auth!, req.body);
  sendSuccess(req, res, plan, req.body.persist ? 201 : 200);
});

export const rebalancePlan = asyncHandler(async (req: Request, res: Response) => {
  const plan = await learningService.rebalanceStudentSchedule(req.auth!, req.body);
  sendSuccess(req, res, plan);
});

export const askAssistant = asyncHandler(async (req: Request, res: Response) => {
  const reply = await learningService.queryAiCareerAssistant(req.auth!, req.body);
  sendSuccess(req, res, reply);
});
