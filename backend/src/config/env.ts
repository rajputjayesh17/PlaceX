import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().min(1).default('/api/v1'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_JWT_SECRET: z.string().min(1).optional(),
  AUTH_REDIRECT_URL: z.string().url().default('http://localhost:5173/login'),
  SUPABASE_STORAGE_BUCKET_RESUMES: z.string().min(1).default('resumes'),
  SUPABASE_STORAGE_BUCKET_CERTIFICATES: z.string().min(1).default('certificates'),
  MAX_RESUME_SIZE_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(20),
  GITHUB_TOKEN: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),
  JUDGE0_API_URL: z.string().url().optional().or(z.literal('')),
  JUDGE0_API_KEY: z.string().optional(),
  JUDGE0_API_HOST: z.string().optional(),
  EXECUTION_TIME_LIMIT_SECONDS: z.coerce.number().min(0.5).max(10).default(2),
  EXECUTION_MEMORY_LIMIT_KB: z.coerce.number().int().min(16000).max(512000).default(128000),
  // Backend-only optional LLM API keys (NEVER expose in frontend or extension)
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
});

export type AppEnv = z.infer<typeof EnvSchema> & {
  allowedOrigins: string[];
  isSupabaseConfigured: boolean;
};

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  return (
    val.includes('your-project-ref') ||
    val.includes('your-supabase-') ||
    val === 'placeholder'
  );
}

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
  }

  const data = parsed.data;
  const allowedOrigins = data.CORS_ALLOWED_ORIGINS.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const isSupabaseConfigured =
    !isPlaceholder(data.SUPABASE_URL) &&
    !isPlaceholder(data.SUPABASE_ANON_KEY) &&
    !isPlaceholder(data.SUPABASE_SERVICE_ROLE_KEY);

  if (data.NODE_ENV === 'production' && !isSupabaseConfigured) {
    throw new Error('Production environment requires valid SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.');
  }

  return {
    ...data,
    allowedOrigins,
    isSupabaseConfigured,
  };
}

export const env: AppEnv = loadEnv();
