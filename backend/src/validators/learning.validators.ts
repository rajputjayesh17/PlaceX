import { z } from 'zod';

export const createActivitySessionSchema = z.object({
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  topic: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  durationMinutes: z.coerce.number().int().min(1).max(1440),
  resourceType: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(2000).optional(),
  source: z.enum(['manual', 'extension']).default('manual'),
  platform: z.string().trim().min(1).max(60).default('manual'),
});

export const extensionSessionSyncSchema = z.object({
  sessions: z
    .array(
      z.object({
        clientSessionId: z.string().trim().min(4).max(120),
        sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        platform: z.string().trim().min(2).max(60),
        topic: z.string().trim().min(2).max(160),
        category: z.string().trim().min(2).max(80),
        durationSeconds: z.coerce.number().int().min(10).max(43200),
        startedAt: z.string().datetime(),
        endedAt: z.string().datetime(),
      })
    )
    .min(1)
    .max(100),
  dailyGoalMinutes: z.coerce.number().int().min(10).max(720).optional(),
});

export const deleteSessionsQuerySchema = z.object({
  source: z.enum(['manual', 'extension']).optional(),
});

export const createLearningResourceSchema = z.object({
  title: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(80),
  resourceType: z.string().trim().min(2).max(60),
  url: z.string().url(),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  estimatedHours: z.coerce.number().min(0.25).max(200).default(2),
});

export const createLearningPlanSchema = z.object({
  title: z.string().trim().min(2).max(160),
  targetRole: z.string().trim().min(2).max(100),
  targetWeeks: z.coerce.number().int().min(1).max(52).default(12),
});

export const createLearningTaskSchema = z.object({
  planId: z.string().uuid(),
  resourceId: z.string().uuid().optional(),
  phaseNumber: z.coerce.number().int().min(1).max(12).default(1),
  title: z.string().trim().min(2).max(200),
  estimatedHours: z.coerce.number().min(0.25).max(100).default(2),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const updateLearningTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  completed: z.boolean().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const adaptivePlanRequestSchema = z.object({
  targetCompany: z.string().trim().min(2).max(120).optional(),
  targetRole: z.string().trim().min(2).max(100).optional(),
  weakTopics: z.array(z.string().trim().min(1)).max(15).default([]),
  weeklyHoursAvailable: z.coerce.number().min(2).max(70).default(14),
  placementDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  referenceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  persist: z.boolean().default(false),
});

export const adaptiveTaskSnapshotSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2).max(200),
  taskType: z
    .enum(['dsa', 'development', 'course', 'revision', 'assessment', 'mock_interview', 'project'])
    .default('dsa'),
  skillName: z.string().default('DSA'),
  assessmentCategory: z.string().optional(),
  weekNumber: z.coerce.number().int().min(1).default(1),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  estimatedHours: z.coerce.number().min(0.25).max(40).default(1),
  priority: z.enum(['critical', 'high', 'medium', 'low']).default('high'),
  completed: z.boolean().default(false),
  missed: z.boolean().default(false),
  isRevision: z.boolean().default(false),
  rescheduledCount: z.coerce.number().int().min(0).default(0),
  resourceName: z.string().optional(),
  resourceUrl: z.string().optional(),
  reason: z.string().default(''),
});

export const rebalancePlanRequestSchema = z.object({
  targetCompany: z.string().trim().min(2).max(120).default('Razorpay'),
  targetRole: z.string().trim().min(2).max(100).default('Full-Stack Engineer'),
  weeklyHoursAvailable: z.coerce.number().min(2).max(70).default(14),
  placementDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  referenceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  existingTasks: z.array(adaptiveTaskSnapshotSchema).min(1).max(100),
});

export const careerAssistantChatSchema = z.object({
  question: z.string().trim().min(2).max(1500),
  targetCompany: z.string().trim().max(120).optional(),
  targetRole: z.string().trim().max(100).optional(),
  untrustedContextText: z.string().max(8000).optional(),
});
