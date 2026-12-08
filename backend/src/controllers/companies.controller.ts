import { Request, Response } from 'express';
import * as companiesService from '../services/companies.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCompanies = asyncHandler(async (req: Request, res: Response) => {
  const tier = typeof req.query.tier === 'string' ? req.query.tier : undefined;
  const items = await companiesService.listCompanies(req.auth!, tier);
  sendSuccess(req, res, items);
});

export const createCompany = asyncHandler(async (req: Request, res: Response) => {
  const created = await companiesService.createCompany(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const listRoles = asyncHandler(async (req: Request, res: Response) => {
  const companyId = typeof req.query.companyId === 'string' ? req.query.companyId : undefined;
  const items = await companiesService.listJobRoles(req.auth!, companyId);
  sendSuccess(req, res, items);
});

export const createRole = asyncHandler(async (req: Request, res: Response) => {
  const created = await companiesService.createJobRole(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const listSalaries = asyncHandler(async (req: Request, res: Response) => {
  const items = await companiesService.listSalaryRecords(req.auth!, {
    role: typeof req.query.role === 'string' ? req.query.role : undefined,
    city: typeof req.query.city === 'string' ? req.query.city : undefined,
    experienceBand:
      typeof req.query.experienceBand === 'string' ? req.query.experienceBand : undefined,
  });
  sendSuccess(req, res, items);
});

export const createSalary = asyncHandler(async (req: Request, res: Response) => {
  const created = await companiesService.createSalaryRecord(req.auth!, req.body);
  sendSuccess(req, res, created, 201);
});

export const getRoleMatches = asyncHandler(async (req: Request, res: Response) => {
  const report = await companiesService.getCompanyRoleMatchReport(req.auth!, {
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    role: typeof req.query.role === 'string' ? req.query.role : undefined,
    city: typeof req.query.city === 'string' ? req.query.city : undefined,
  });
  sendSuccess(req, res, report);
});

export const getSalaryIntelligence = asyncHandler(async (req: Request, res: Response) => {
  const report = await companiesService.getSalaryIntelligenceReport(req.auth!, {
    role: typeof req.query.role === 'string' ? req.query.role : undefined,
    city: typeof req.query.city === 'string' ? req.query.city : undefined,
    experienceBand:
      typeof req.query.experienceBand === 'string' ? req.query.experienceBand : undefined,
    company: typeof req.query.company === 'string' ? req.query.company : undefined,
    includeReferenceSamples: req.query.includeReferenceSamples !== 'false',
  });
  sendSuccess(req, res, report);
});

export const simulateSalary = asyncHandler(async (req: Request, res: Response) => {
  const simulation = await companiesService.simulateSalaryScenario(req.auth!, req.body);
  sendSuccess(req, res, simulation);
});
