# PlacementIQ Backend

Node.js + Express + TypeScript REST API backed by Supabase Auth, PostgreSQL (22 RLS-protected tables), and private Supabase Storage buckets.

## Structure

- `src/config/` — Zod-validated environment configuration (`env.ts`), Supabase client factory (`supabase.ts`), structured JSON logger (`logger.ts`)
- `src/controllers/` — Modular HTTP handlers for Health, Auth, Profile, Skills, Companies/Salaries, Assessments, Learning, Resumes, Applications, Notifications, and Admin
- `src/db/` — Pagination & Supabase PostgREST error mapping utilities (`supabaseHelpers.ts`)
- `src/errors/` — Typed `AppError` hierarchy
- `src/middleware/` — `requireAuth`, `requireRole` RBAC, Zod validators, rate limiters, PDF upload validation (`multer` + `%PDF-` magic header check), centralized `errorHandler`
- `src/routes/` — Versioned Express routers (`/api/health` and `/api/v1/*`)
- `src/services/` — Domain business logic and Supabase SDK integrations
- `src/validators/` — Zod schemas across every API boundary
- `supabase/migrations/` — Sequential SQL schema (`001_initial_schema.sql`), RLS & Storage policies (`002_rls_and_storage.sql`), and starter catalog seeds (`003_seed_catalog.sql`)
- `tests/` — Vitest + Supertest API/RBAC/migration test suites

## Setup

1. Copy `.env.example` to `.env` and fill in your Supabase project credentials (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`).
2. Apply migrations `001` -> `003` in your Supabase SQL Editor (or Supabase CLI).
3. Run scripts:

```bash
npm run dev    # Start development server with tsx watch
npm run build  # Compile TypeScript (tsc)
npm run lint   # Run ESLint
npm test       # Run Vitest suite
```
