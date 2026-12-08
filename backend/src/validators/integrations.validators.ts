import { z } from 'zod';
import { ALL_PLATFORM_IDS } from '../integrations/platformRegistry.js';

const platformEnum = z.enum([ALL_PLATFORM_IDS[0], ...ALL_PLATFORM_IDS.slice(1)] as [
  (typeof ALL_PLATFORM_IDS)[number],
  ...(typeof ALL_PLATFORM_IDS)[number][],
]);

export const platformParamSchema = z.object({
  platform: platformEnum,
});

export const connectPlatformSchema = z.object({
  platform: platformEnum,
  username: z.string().trim().min(1, 'Username or handle is required').max(120),
  profileUrl: z.string().url('Valid profile URL is required'),
});

export const syncPlatformSchema = z.object({
  username: z.string().trim().min(1).max(120).optional(),
  accessToken: z.string().trim().min(1).max(500).optional(),
});

export const importPlatformDataSchema = z.object({
  metrics: z.record(z.unknown()).optional(),
  csvText: z.string().trim().min(5).max(200000).optional(),
  certificates: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(160),
        issuer: z.string().trim().max(120).optional(),
        credentialId: z.string().trim().max(120).optional(),
        credentialUrl: z.string().url().optional(),
        issuedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
    )
    .max(50)
    .optional(),
  internships: z
    .array(
      z.object({
        companyName: z.string().trim().min(2).max(140),
        roleTitle: z.string().trim().min(2).max(140),
        location: z.string().trim().max(120).optional(),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        highlights: z.string().trim().max(2000).optional(),
      })
    )
    .max(30)
    .optional(),
});

export const analyzeGitHubRepoSchema = z.object({
  repository: z.string().trim().min(3, 'Enter owner/repo or GitHub URL').max(300),
  accessToken: z.string().trim().min(1).max(500).optional(),
  saveToProjects: z.boolean().default(false),
});

export const verifyEvidenceSchema = z.object({
  entityType: z.enum(['certificates', 'projects', 'internships', 'skill_evidence', 'platform_connections']),
  verificationStatus: z.enum(['verified', 'unverified']),
});
