import { Router } from 'express';
import * as intCtrl from '../controllers/integrations.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateParams } from '../middleware/validate.middleware.js';
import { uuidParamSchema } from '../validators/common.validators.js';
import {
  analyzeGitHubRepoSchema,
  connectPlatformSchema,
  importPlatformDataSchema,
  platformParamSchema,
  syncPlatformSchema,
  verifyEvidenceSchema,
} from '../validators/integrations.validators.js';

const router = Router();

// Public platform capability catalog so frontend can inspect supported modes & limitations cleanly
router.get('/platforms', intCtrl.getSupportedPlatforms);

router.use(requireAuth);

router.post('/connect', validateBody(connectPlatformSchema), intCtrl.connectPlatform);
router.post(
  '/:platform/sync',
  validateParams(platformParamSchema),
  validateBody(syncPlatformSchema),
  intCtrl.syncPlatform
);
router.post(
  '/:platform/import',
  validateParams(platformParamSchema),
  validateBody(importPlatformDataSchema),
  intCtrl.importPlatformData
);

// GitHub Project Analyzer (uses official GitHub REST API)
router.get('/github/oauth-url', intCtrl.getGitHubOAuthUrl);
router.post('/github/analyze', validateBody(analyzeGitHubRepoSchema), intCtrl.analyzeGitHubRepo);

// Officer/Admin evidence verification
router.patch(
  '/evidence/:id/verify',
  requireRole('placement_officer', 'admin'),
  validateParams(uuidParamSchema),
  validateBody(verifyEvidenceSchema),
  intCtrl.verifyEvidence
);

export default router;
