import { z } from 'zod';
import { ALL_PLATFORM_IDS } from '../integrations/platformRegistry.js';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  college: z.string().trim().max(160).nullable().optional(),
  degree: z.string().trim().max(80).nullable().optional(),
  branch: z.string().trim().max(120).nullable().optional(),
  graduationYear: z.coerce.number().int().min(2000).max(2040).nullable().optional(),
  cgpa: z.coerce.number().min(0).max(10).nullable().optional(),
  targetRole: z.string().trim().max(100).nullable().optional(),
  targetCompanies: z.array(z.string().trim().min(1).max(100)).max(25).optional(),
  technicalSkills: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
  preferredLocations: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  headline: z.string().trim().max(240).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  githubUrl: z.string().url().nullable().optional(),
  linkedinUrl: z.string().url().nullable().optional(),
  portfolioUrl: z.string().url().nullable().optional(),
});

export const platformConnectionSchema = z.object({
  platform: z.enum([ALL_PLATFORM_IDS[0], ...ALL_PLATFORM_IDS.slice(1), 'portfolio'] as [string, ...string[]]),
  username: z.string().trim().min(1).max(100),
  profileUrl: z.string().url('Valid profile URL is required'),
  metricsJson: z.record(z.unknown()).optional(),
});

export const certificateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  issuer: z.string().trim().min(2).max(120),
  credentialId: z.string().trim().max(120).optional(),
  credentialUrl: z.string().url().optional(),
  issuedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sourcePlatform: z.string().trim().max(60).optional(),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(140),
  summary: z.string().trim().min(10).max(1500),
  techStack: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
  impactMetric: z.string().trim().max(240).optional(),
  repoUrl: z.string().url().optional(),
  liveUrl: z.string().url().optional(),
  featured: z.boolean().optional(),
  sourcePlatform: z.string().trim().max(60).optional(),
});

export const internshipSchema = z.object({
  companyName: z.string().trim().min(2).max(140),
  roleTitle: z.string().trim().min(2).max(140),
  location: z.string().trim().max(120).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  isCurrent: z.boolean().optional(),
  highlights: z.string().trim().max(2000).optional(),
  sourcePlatform: z.string().trim().max(60).optional(),
});
