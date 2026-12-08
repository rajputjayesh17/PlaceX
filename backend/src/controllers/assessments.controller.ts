import { Request, Response } from 'express';
import * as assessmentsService from '../services/assessments.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTemplates = asyncHandler(async (req: Request, res: Response) => {
  sendSuccess(req, res, assessmentsService.listOriginalAssessmentTemplates());
});

export const listAssessments = asyncHandler(async (req: Request, res: Response) => {
  const items = await assessmentsService.listAssessments(req.auth!, {
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    difficulty: typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined,
  });
  sendSuccess(req, res, items);
});

export const getAssessment = asyncHandler(async (req: Request, res: Response) => {
  const data = await assessmentsService.getAssessmentWithQuestions(req.auth!, String(req.params.id));
  sendSuccess(req, res, data);
});

export const createAssessment = asyncHandler(async (req: Request, res: Response) => {
  const created = await assessmentsService.createAssessment(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const addQuestion = asyncHandler(async (req: Request, res: Response) => {
  const created = await assessmentsService.addQuestionToAssessment(req.auth!, String(req.params.id), req.body);
  sendSuccess(req, res, created, 201);
});

export const runCode = asyncHandler(async (req: Request, res: Response) => {
  const result = await assessmentsService.runSampleCodingQuestion(
    req.auth!,
    String(req.params.id),
    String(req.params.questionId),
    req.body
  );
  sendSuccess(req, res, result, 200);
});

export const submitCode = asyncHandler(async (req: Request, res: Response) => {
  const result = await assessmentsService.submitAndGradeCodingQuestion(
    req.auth!,
    String(req.params.id),
    String(req.params.questionId),
    req.body
  );
  sendSuccess(req, res, result, 201);
});

export const submitAssessment = asyncHandler(async (req: Request, res: Response) => {
  const gradedResult = await assessmentsService.submitAndGradeAssessment(
    req.auth!,
    String(req.params.id),
    req.body.answers
  );
  sendSuccess(req, res, gradedResult, 201);
});

export const listMyResults = asyncHandler(async (req: Request, res: Response) => {
  const items = await assessmentsService.listOwnAssessmentResults(req.auth!);
  sendSuccess(req, res, items);
});

export const listMySubmissions = asyncHandler(async (req: Request, res: Response) => {
  const items = await assessmentsService.listOwnSubmissions(req.auth!);
  sendSuccess(req, res, items);
});

export const getMyAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const analytics = await assessmentsService.getOwnAssessmentAnalytics(req.auth!);
  sendSuccess(req, res, analytics);
});
