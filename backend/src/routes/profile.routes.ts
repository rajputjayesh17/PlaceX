import { Router } from 'express';
import * as profileCtrl from '../controllers/profile.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { uploadRateLimiter } from '../middleware/rateLimit.middleware.js';
import { certificateSingleUpload, validateCertificateFile } from '../middleware/upload.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.middleware.js';
import { paginationQuerySchema, uuidParamSchema } from '../validators/common.validators.js';
import {
  certificateSchema,
  internshipSchema,
  platformConnectionSchema,
  projectSchema,
  updateProfileSchema,
} from '../validators/profile.validators.js';

const router = Router();

router.use(requireAuth);

router.get('/me', profileCtrl.getMe);
router.patch('/me', validateBody(updateProfileSchema), profileCtrl.updateMe);
router.get('/evidence-wallet', profileCtrl.getEvidenceWallet);

// Cohort view restricted to Placement Officers & Administrators
router.get(
  '/students',
  requireRole('placement_officer', 'admin'),
  validateQuery(paginationQuerySchema),
  profileCtrl.listCohortStudents
);

router.get('/platforms', profileCtrl.listPlatforms);
router.put('/platforms', validateBody(platformConnectionSchema), profileCtrl.upsertPlatform);

router.get('/certificates', profileCtrl.listCertificates);
router.post('/certificates', validateBody(certificateSchema), profileCtrl.createCertificate);
router.post(
  '/certificates/upload',
  uploadRateLimiter,
  certificateSingleUpload,
  validateCertificateFile,
  validateBody(certificateSchema),
  profileCtrl.uploadCertificateFile
);
router.get('/certificates/:id/download-url', validateParams(uuidParamSchema), profileCtrl.getCertificateDownloadUrl);
router.delete('/certificates/:id', validateParams(uuidParamSchema), profileCtrl.removeCertificate);

router.get('/projects', profileCtrl.listProjects);
router.post('/projects', validateBody(projectSchema), profileCtrl.createProject);
router.delete('/projects/:id', validateParams(uuidParamSchema), profileCtrl.removeProject);

router.get('/internships', profileCtrl.listInternships);
router.post('/internships', validateBody(internshipSchema), profileCtrl.createInternship);
router.delete('/internships/:id', validateParams(uuidParamSchema), profileCtrl.removeInternship);

export default router;
