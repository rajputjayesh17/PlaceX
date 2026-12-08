import { Router } from 'express';
import * as careerCtrl from '../controllers/career.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { uploadRateLimiter } from '../middleware/rateLimit.middleware.js';
import { resumeSingleUpload, validatePdfFile } from '../middleware/upload.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.middleware.js';
import {
  createApplicationSchema,
  resumeJdAnalyzeSchema,
  resumeMetadataSchema,
  updateApplicationSchema,
  updateNotificationSchema,
  updateUserRoleSchema,
} from '../validators/career.validators.js';
import { paginationQuerySchema, uuidParamSchema } from '../validators/common.validators.js';

export const resumesRouter = Router();
resumesRouter.use(requireAuth);
resumesRouter.get('/', careerCtrl.listResumes);
resumesRouter.post('/analyze-jd', validateBody(resumeJdAnalyzeSchema), careerCtrl.analyzeResumeJd);
resumesRouter.post(
  '/upload',
  uploadRateLimiter,
  resumeSingleUpload,
  validatePdfFile,
  validateBody(resumeMetadataSchema),
  careerCtrl.uploadResume
);
resumesRouter.get('/:id/download-url', validateParams(uuidParamSchema), careerCtrl.getResumeDownloadUrl);
resumesRouter.delete('/:id', validateParams(uuidParamSchema), careerCtrl.deleteResume);

export const applicationsRouter = Router();
applicationsRouter.use(requireAuth);
applicationsRouter.get('/', careerCtrl.listApplications);
applicationsRouter.post('/', validateBody(createApplicationSchema), careerCtrl.createApplication);
applicationsRouter.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateApplicationSchema),
  careerCtrl.updateApplication
);
applicationsRouter.delete('/:id', validateParams(uuidParamSchema), careerCtrl.deleteApplication);

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);
notificationsRouter.get('/', careerCtrl.listNotifications);
notificationsRouter.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateNotificationSchema),
  careerCtrl.updateNotification
);

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('admin'));
adminRouter.patch(
  '/users/:id/role',
  validateParams(uuidParamSchema),
  validateBody(updateUserRoleSchema),
  careerCtrl.updateUserRole
);
adminRouter.get('/audit-logs', validateQuery(paginationQuerySchema), careerCtrl.getAuditLogs);
