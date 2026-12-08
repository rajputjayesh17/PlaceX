import { z } from 'zod';

export const resumeMetadataSchema = z.object({
  label: z.string().trim().min(2).max(120),
  targetRole: z.string().trim().min(2).max(100),
  extractedText: z.string().max(40000).optional(),
  isPrimary: z.coerce.boolean().optional(),
});

export const createApplicationSchema = z.object({
  companyId: z.string().uuid().optional(),
  jobRoleId: z.string().uuid().optional(),
  resumeId: z.string().uuid().optional(),
  companyName: z.string().trim().min(1).max(140),
  roleTitle: z.string().trim().min(1).max(140),
  location: z.string().trim().max(120).default('Remote'),
  stage: z
    .enum(['Saved', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected'])
    .default('Saved'),
  ctcLabel: z.string().trim().max(60).optional(),
  appliedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nextMilestoneDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  matchScore: z.coerce.number().int().min(0).max(100).optional(),
  source: z.string().trim().max(80).default('Company Career Site'),
  notes: z.string().trim().max(3000).optional(),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const updateNotificationSchema = z.object({
  isRead: z.boolean(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['student', 'placement_officer', 'admin']),
});

export const resumeJdAnalyzeSchema = z.object({
  resumeId: z.string().uuid().optional(),
  resumeText: z.string().max(40000).optional(),
  jobDescriptionText: z.string().trim().min(10).max(20000),
  targetRole: z.string().trim().min(2).max(100).default('Full-Stack Engineer'),
  targetCompany: z.string().trim().max(120).optional(),
});
