import { z } from 'zod';

export const createCompanySchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  category: z
    .enum([
      'Premium Product Companies',
      'Product-Based Companies',
      'Mid-Sized Technology Companies',
      'IT Services Companies',
      'Consulting Companies',
      'Startups',
    ])
    .default('Product-Based Companies'),
  tier: z.string().trim().min(2).max(80),
  industry: z.string().trim().min(2).max(120).default('Software & Technology'),
  location: z.string().trim().min(2).max(120),
  locations: z.array(z.string().trim().min(2)).default([]),
  websiteUrl: z.string().url().optional(),
  applicationUrl: z.string().url().optional(),
  hiringStatus: z.enum(['Actively Hiring', 'Upcoming Drive', 'Off-Campus Open', 'Paused']).default('Actively Hiring'),
  difficulty: z.enum(['Moderate', 'High', 'Very High']).default('High'),
  assessmentTopics: z.array(z.string().trim().min(1)).default([]),
  overview: z.string().trim().max(2000).default(''),
});

export const createJobRoleSchema = z.object({
  companyId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  roleFamily: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(120),
  employmentType: z.enum(['Full-Time', 'Internship', 'Intern + PPO']).default('Full-Time'),
  ctcRangeLpa: z.string().trim().max(60).optional(),
  requiredSkills: z.array(z.string().trim().min(1)).default([]),
  interviewRounds: z.array(z.string().trim().min(1)).default([]),
  minCgpa: z.coerce.number().min(0).max(10).default(0),
});

export const createSalaryRecordSchema = z.object({
  companyId: z.string().uuid().optional(),
  companyName: z.string().trim().min(2).max(140).optional(),
  jobRoleId: z.string().uuid().optional(),
  roleTitle: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  experienceBand: z.string().trim().min(2).max(60),
  p25Lpa: z.coerce.number().min(0),
  p50Lpa: z.coerce.number().min(0),
  p75Lpa: z.coerce.number().min(0),
  p90Lpa: z.coerce.number().min(0),
  baseSharePct: z.coerce.number().int().min(0).max(100).default(75),
  bonusSharePct: z.coerce.number().int().min(0).max(100).default(12),
  equitySharePct: z.coerce.number().int().min(0).max(100).default(13),
  sampleSize: z.coerce.number().int().min(1).default(1),
  recordedYear: z.coerce.number().int().min(2020).max(2035).default(2026),
  source: z.string().trim().min(2).max(160).default('Student Reported'),
  compensationType: z
    .enum(['CTC (Fixed + Variable + Equity)', 'Fixed + Performance Bonus', 'Fixed Cash Offer'])
    .default('CTC (Fixed + Variable + Equity)'),
});

export const salaryQuerySchema = z.object({
  role: z.string().trim().optional(),
  city: z.string().trim().optional(),
  experienceBand: z.string().trim().optional(),
  company: z.string().trim().optional(),
  includeReferenceSamples: z.enum(['true', 'false']).optional(),
});

export const companyMatchQuerySchema = z.object({
  category: z.string().trim().optional(),
  role: z.string().trim().optional(),
  city: z.string().trim().optional(),
});

export const salarySimulateBodySchema = z.object({
  targetRole: z.string().trim().min(2).max(120).optional(),
  targetCity: z.string().trim().min(2).max(80).optional(),
  experienceBand: z.enum(['Campus Fresher', '0-1 Years', '1-3 Years']).default('Campus Fresher'),
  dsaScore: z.coerce.number().min(0).max(100).optional(),
  devScore: z.coerce.number().min(0).max(100).optional(),
  assessmentReadinessPct: z.coerce.number().min(0).max(100).optional(),
  verifiedProjectsCount: z.coerce.number().int().min(0).max(10).optional(),
  internshipsCount: z.coerce.number().int().min(0).max(5).optional(),
});
