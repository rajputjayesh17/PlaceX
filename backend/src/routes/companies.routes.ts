import { Router } from 'express';
import * as companiesCtrl from '../controllers/companies.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateQuery } from '../middleware/validate.middleware.js';
import {
  companyMatchQuerySchema,
  createCompanySchema,
  createJobRoleSchema,
  createSalaryRecordSchema,
  salaryQuerySchema,
  salarySimulateBodySchema,
} from '../validators/companies.validators.js';

const router = Router();

router.use(requireAuth);

router.get('/matches', validateQuery(companyMatchQuerySchema), companiesCtrl.getRoleMatches);
router.get('/salary-intelligence', validateQuery(salaryQuerySchema), companiesCtrl.getSalaryIntelligence);
router.post('/salary-simulate', validateBody(salarySimulateBodySchema), companiesCtrl.simulateSalary);

router.get('/', companiesCtrl.listCompanies);
router.post('/', requireRole('placement_officer', 'admin'), validateBody(createCompanySchema), companiesCtrl.createCompany);

router.get('/roles', companiesCtrl.listRoles);
router.post('/roles', requireRole('placement_officer', 'admin'), validateBody(createJobRoleSchema), companiesCtrl.createRole);

router.get('/salaries', validateQuery(salaryQuerySchema), companiesCtrl.listSalaries);
router.post('/salaries', validateBody(createSalaryRecordSchema), companiesCtrl.createSalary);

export default router;
