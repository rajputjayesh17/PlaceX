import { z } from 'zod';
import { ASSESSMENT_CATEGORIES } from '../assessments/questionBank.js';

export const createAssessmentSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum([ASSESSMENT_CATEGORIES[0], ...ASSESSMENT_CATEGORIES.slice(1)] as [string, ...string[]]),
  topic: z.string().trim().min(2).max(120),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  durationMinutes: z.coerce.number().int().min(5).max(240),
  maxScore: z.coerce.number().int().min(10).max(1000).default(100),
  assessmentType: z.enum(['mcq', 'coding', 'mixed', 'debugging']).default('mixed'),
  isPracticeSimulation: z.boolean().default(false),
  simulationLabel: z.string().trim().max(240).optional(),
  isPublished: z.boolean().default(true),
});

export const createQuestionSchema = z.object({
  questionType: z.enum(['mcq', 'coding', 'debugging']).default('mcq'),
  topic: z.string().trim().max(120).default(''),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  prompt: z.string().trim().min(5).max(3000),
  options: z.array(z.string().trim().min(1)).min(2).max(6).optional(),
  correctOptionIndex: z.coerce.number().int().min(0).max(5).optional(),
  explanation: z.string().trim().max(2000).default(''),
  inputFormat: z.string().trim().max(1000).default(''),
  outputFormat: z.string().trim().max(1000).default(''),
  constraintsText: z.string().trim().max(1000).default(''),
  examples: z
    .array(z.object({ input: z.string(), output: z.string(), explanation: z.string().default('') }))
    .default([]),
  starterCode: z.record(z.enum(['python', 'c', 'cpp', 'javascript']), z.string()).default({}),
  sampleTestCases: z.array(z.object({ stdin: z.string(), expectedOutput: z.string() })).default([]),
  hiddenTestCases: z.array(z.object({ stdin: z.string(), expectedOutput: z.string() })).default([]),
  timeLimitSeconds: z.coerce.number().min(0.5).max(5).default(2),
  memoryLimitKb: z.coerce.number().int().min(16000).max(256000).default(128000),
  points: z.coerce.number().int().min(1).max(200).default(25),
  orderIndex: z.coerce.number().int().min(1).default(1),
});

export const submitAssessmentSchema = z.object({
  answers: z.record(z.string().uuid(), z.coerce.number().int().min(0).max(5)),
});

export const executeCodeSchema = z.object({
  language: z.enum(['python', 'c', 'cpp', 'javascript']),
  sourceCode: z.string().min(1, 'Source code cannot be empty').max(50000, 'Source code exceeds 50 KB'),
});

export const questionIdParamSchema = z.object({
  id: z.string().uuid('Invalid assessment ID'),
  questionId: z.string().uuid('Invalid question ID'),
});

export const assessmentFilterQuerySchema = z.object({
  category: z.string().trim().optional(),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
});
