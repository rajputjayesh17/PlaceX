import { Router } from 'express';
import * as learningCtrl from '../controllers/learning.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.middleware.js';
import { uuidParamSchema } from '../validators/common.validators.js';
import {
  adaptivePlanRequestSchema,
  careerAssistantChatSchema,
  createActivitySessionSchema,
  createLearningPlanSchema,
  createLearningResourceSchema,
  createLearningTaskSchema,
  deleteSessionsQuerySchema,
  extensionSessionSyncSchema,
  rebalancePlanRequestSchema,
  updateLearningTaskSchema,
} from '../validators/learning.validators.js';

const router = Router();

router.use(requireAuth);

router.get('/courses', learningCtrl.getCourseRecommendations);
router.post('/plans/adaptive', validateBody(adaptivePlanRequestSchema), learningCtrl.buildAdaptivePlan);
router.post('/plans/rebalance', validateBody(rebalancePlanRequestSchema), learningCtrl.rebalancePlan);
router.post('/assistant/chat', validateBody(careerAssistantChatSchema), learningCtrl.askAssistant);

router.get('/sessions', learningCtrl.listSessions);
router.post('/sessions', validateBody(createActivitySessionSchema), learningCtrl.createSession);
router.post('/sessions/sync', validateBody(extensionSessionSyncSchema), learningCtrl.syncExtensionSessions);
router.delete('/sessions', validateQuery(deleteSessionsQuerySchema), learningCtrl.clearSessions);
router.delete('/sessions/:id', validateParams(uuidParamSchema), learningCtrl.removeSession);
router.get('/analytics', learningCtrl.getAnalytics);

router.get('/resources', learningCtrl.listResources);
router.post(
  '/resources',
  requireRole('placement_officer', 'admin'),
  validateBody(createLearningResourceSchema),
  learningCtrl.createResource
);

router.get('/plans', learningCtrl.listPlans);
router.post('/plans', validateBody(createLearningPlanSchema), learningCtrl.createPlan);
router.post('/tasks', validateBody(createLearningTaskSchema), learningCtrl.createTask);
router.patch('/tasks/:id', validateParams(uuidParamSchema), validateBody(updateLearningTaskSchema), learningCtrl.updateTask);

export default router;
