import { Router } from 'express';
import * as skillsCtrl from '../controllers/skills.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.middleware.js';
import { uuidParamSchema } from '../validators/common.validators.js';
import {
  createSkillCatalogSchema,
  createSkillEvidenceSchema,
  skillIntelligenceQuerySchema,
  updateSkillEvidenceSchema,
} from '../validators/skills.validators.js';

const router = Router();

router.get('/intelligence/methodology', skillsCtrl.getScoringMethodology);

router.use(requireAuth);

router.get('/intelligence', validateQuery(skillIntelligenceQuerySchema), skillsCtrl.getMySkillIntelligence);

router.get('/catalog', skillsCtrl.getSkillCatalog);
router.post(
  '/catalog',
  requireRole('placement_officer', 'admin'),
  validateBody(createSkillCatalogSchema),
  skillsCtrl.createCatalogSkill
);

router.get('/evidence', skillsCtrl.getMySkillEvidence);
router.post('/evidence', validateBody(createSkillEvidenceSchema), skillsCtrl.addSkillEvidence);
router.patch(
  '/evidence/:id',
  validateParams(uuidParamSchema),
  validateBody(updateSkillEvidenceSchema),
  skillsCtrl.updateSkillEvidence
);
router.delete('/evidence/:id', validateParams(uuidParamSchema), skillsCtrl.removeSkillEvidence);

export default router;
