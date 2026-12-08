import { Router } from 'express';
import * as assessmentsCtrl from '../controllers/assessments.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.middleware.js';
import {
  assessmentFilterQuerySchema,
  createAssessmentSchema,
  createQuestionSchema,
  executeCodeSchema,
  questionIdParamSchema,
  submitAssessmentSchema,
} from '../validators/assessments.validators.js';
import { uuidParamSchema } from '../validators/common.validators.js';

const router = Router();

// Public question bank catalog metadata (omits hidden test cases and answer keys)
router.get('/question-bank', assessmentsCtrl.listTemplates);

router.use(requireAuth);

router.get('/', validateQuery(assessmentFilterQuerySchema), assessmentsCtrl.listAssessments);
router.post('/', requireRole('placement_officer', 'admin'), validateBody(createAssessmentSchema), assessmentsCtrl.createAssessment);

router.get('/results/me', assessmentsCtrl.listMyResults);
router.get('/submissions/me', assessmentsCtrl.listMySubmissions);
router.get('/analytics/me', assessmentsCtrl.getMyAnalytics);

router.get('/:id', validateParams(uuidParamSchema), assessmentsCtrl.getAssessment);
router.post(
  '/:id/questions',
  requireRole('placement_officer', 'admin'),
  validateParams(uuidParamSchema),
  validateBody(createQuestionSchema),
  assessmentsCtrl.addQuestion
);

// Isolated coding sandbox execution (Judge0 or clearly labelled Demo Mode)
router.post(
  '/:id/questions/:questionId/run',
  validateParams(questionIdParamSchema),
  validateBody(executeCodeSchema),
  assessmentsCtrl.runCode
);
router.post(
  '/:id/questions/:questionId/submit-code',
  validateParams(questionIdParamSchema),
  validateBody(executeCodeSchema),
  assessmentsCtrl.submitCode
);

router.post(
  '/:id/submit',
  validateParams(uuidParamSchema),
  validateBody(submitAssessmentSchema),
  assessmentsCtrl.submitAssessment
);

export default router;
