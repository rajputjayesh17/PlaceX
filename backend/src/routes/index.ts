import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import assessmentsRoutes from './assessments.routes.js';
import authRoutes from './auth.routes.js';
import {
  adminRouter,
  applicationsRouter,
  notificationsRouter,
  resumesRouter,
} from './career.routes.js';
import companiesRoutes from './companies.routes.js';
import integrationsRoutes from './integrations.routes.js';
import learningRoutes from './learning.routes.js';
import profileRoutes from './profile.routes.js';
import skillsRoutes from './skills.routes.js';

const router = Router();

router.get('/health', getHealth);
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/skills', skillsRoutes);
router.use('/companies', companiesRoutes);
router.use('/integrations', integrationsRoutes);
router.use('/assessments', assessmentsRoutes);
router.use('/learning', learningRoutes);
router.use('/resumes', resumesRouter);
router.use('/applications', applicationsRouter);
router.use('/notifications', notificationsRouter);
router.use('/admin', adminRouter);

export default router;
