import { z } from 'zod';

export const createSkillCatalogSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  defaultTargetLevel: z.coerce.number().int().min(0).max(100).default(80),
  isCore: z.boolean().default(true),
});

export const createSkillEvidenceSchema = z.object({
  skillId: z.string().uuid('Valid skillId is required'),
  proficiencyLevel: z.coerce.number().int().min(0).max(100),
  targetLevel: z.coerce.number().int().min(0).max(100).default(80),
  evidenceType: z.enum(['self_assessment', 'project', 'certificate', 'assessment', 'platform']),
  title: z.string().trim().min(2).max(160),
  sourceUrl: z.string().url().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateSkillEvidenceSchema = createSkillEvidenceSchema.partial();

export const skillIntelligenceQuerySchema = z.object({
  role: z.string().trim().min(2).max(80).optional(),
  referenceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'referenceDate must be YYYY-MM-DD')
    .optional(),
});
