-- PlacementIQ / PlaceX — 001 Initial Relational Schema (22 Core Tables)
-- Target: Supabase PostgreSQL 15+

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. profiles (extends auth.users with role & academic profile)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'placement_officer', 'admin')),
  college text,
  degree text,
  branch text,
  graduation_year integer CHECK (graduation_year IS NULL OR (graduation_year BETWEEN 2000 AND 2040)),
  cgpa numeric(4,2) CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 10)),
  target_role text,
  preferred_locations text[] NOT NULL DEFAULT '{}',
  headline text,
  bio text,
  github_url text,
  linkedin_url text,
  portfolio_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. skills (canonical skill catalog)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  default_target_level integer NOT NULL DEFAULT 80 CHECK (default_target_level BETWEEN 0 AND 100),
  is_core boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. skill_evidence (student proficiency & supporting proof)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skill_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency_level integer NOT NULL CHECK (proficiency_level BETWEEN 0 AND 100),
  target_level integer NOT NULL DEFAULT 80 CHECK (target_level BETWEEN 0 AND 100),
  evidence_type text NOT NULL
    CHECK (evidence_type IN ('self_assessment', 'project', 'certificate', 'assessment', 'platform')),
  title text NOT NULL,
  source_url text,
  notes text DEFAULT '',
  verified boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_practiced_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 4. platform_connections (external coding & career profile links)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform text NOT NULL
    CHECK (platform IN ('github', 'leetcode', 'codeforces', 'hackerrank', 'linkedin', 'portfolio')),
  username text NOT NULL,
  profile_url text NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  metrics_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, platform)
);

-- ---------------------------------------------------------------------------
-- 5. certificates (verified student certifications)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  issuer text NOT NULL,
  credential_id text,
  credential_url text,
  issued_on date,
  expires_on date,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. projects (student portfolio engineering projects)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text NOT NULL,
  tech_stack text[] NOT NULL DEFAULT '{}',
  impact_metric text,
  repo_url text,
  live_url text,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 7. internships (student internship history)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.internships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  role_title text NOT NULL,
  location text,
  start_date date NOT NULL,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  highlights text NOT NULL DEFAULT '',
  verified_by_officer boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 8. activity_sessions (student learning hours & study log)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  topic text NOT NULL,
  category text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  resource_type text NOT NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 9. companies (target employers directory)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  tier text NOT NULL,
  location text NOT NULL,
  website_url text,
  hiring_status text NOT NULL DEFAULT 'Actively Hiring',
  difficulty text NOT NULL DEFAULT 'High',
  overview text NOT NULL DEFAULT '',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 10. job_roles (open/benchmark roles per company)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  role_family text NOT NULL,
  location text NOT NULL,
  employment_type text NOT NULL DEFAULT 'Full-Time',
  ctc_range_lpa text,
  required_skills text[] NOT NULL DEFAULT '{}',
  interview_rounds text[] NOT NULL DEFAULT '{}',
  min_cgpa numeric(4,2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 11. salary_records (compensation benchmarks)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.salary_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  job_role_id uuid REFERENCES public.job_roles(id) ON DELETE SET NULL,
  role_title text NOT NULL,
  city text NOT NULL,
  experience_band text NOT NULL,
  p25_lpa numeric(6,2) NOT NULL CHECK (p25_lpa >= 0),
  p50_lpa numeric(6,2) NOT NULL CHECK (p50_lpa >= p25_lpa),
  p75_lpa numeric(6,2) NOT NULL CHECK (p75_lpa >= p50_lpa),
  p90_lpa numeric(6,2) NOT NULL CHECK (p90_lpa >= p75_lpa),
  base_share_pct integer NOT NULL DEFAULT 75 CHECK (base_share_pct BETWEEN 0 AND 100),
  bonus_share_pct integer NOT NULL DEFAULT 12 CHECK (bonus_share_pct BETWEEN 0 AND 100),
  equity_share_pct integer NOT NULL DEFAULT 13 CHECK (equity_share_pct BETWEEN 0 AND 100),
  sample_size integer NOT NULL DEFAULT 1 CHECK (sample_size > 0),
  verified boolean NOT NULL DEFAULT false,
  recorded_year integer NOT NULL DEFAULT 2026,
  submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 12. assessments (timed placement readiness evaluations)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  topic text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  max_score integer NOT NULL DEFAULT 100 CHECK (max_score > 0),
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 13. questions (questions belonging to assessments)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  options jsonb NOT NULL,
  correct_option_index integer NOT NULL CHECK (correct_option_index >= 0),
  explanation text NOT NULL DEFAULT '',
  points integer NOT NULL DEFAULT 25 CHECK (points > 0),
  order_index integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 14. submissions (student assessment attempt payloads)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('in_progress', 'submitted', 'graded')),
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 15. assessment_results (server-graded assessment scores)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL UNIQUE REFERENCES public.submissions(id) ON DELETE CASCADE,
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 0),
  max_score integer NOT NULL CHECK (max_score > 0),
  percentage integer NOT NULL CHECK (percentage BETWEEN 0 AND 100),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  feedback_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  graded_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 16. learning_resources (curated study resources)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  resource_type text NOT NULL,
  url text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Intermediate',
  estimated_hours numeric(5,2) NOT NULL DEFAULT 2,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 17. learning_plans (student personalized roadmap)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_role text NOT NULL,
  target_weeks integer NOT NULL DEFAULT 12 CHECK (target_weeks > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 18. learning_tasks (actionable milestones inside a learning plan)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.learning_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id uuid REFERENCES public.learning_resources(id) ON DELETE SET NULL,
  phase_number integer NOT NULL DEFAULT 1,
  title text NOT NULL,
  estimated_hours numeric(5,2) NOT NULL DEFAULT 2,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 19. resumes (resume metadata & private Supabase Storage object path)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text NOT NULL,
  target_role text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes integer NOT NULL CHECK (file_size_bytes >= 0 AND file_size_bytes <= 5242880),
  storage_bucket text NOT NULL DEFAULT 'resumes',
  storage_path text NOT NULL,
  extracted_text text NOT NULL DEFAULT '',
  ats_score integer CHECK (ats_score IS NULL OR (ats_score BETWEEN 0 AND 100)),
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 20. job_applications (student application tracker)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  job_role_id uuid REFERENCES public.job_roles(id) ON DELETE SET NULL,
  resume_id uuid REFERENCES public.resumes(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  role_title text NOT NULL,
  location text NOT NULL DEFAULT 'Remote',
  stage text NOT NULL DEFAULT 'Saved'
    CHECK (stage IN ('Saved', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected')),
  ctc_label text,
  applied_date date NOT NULL DEFAULT CURRENT_DATE,
  next_milestone_date date,
  match_score integer CHECK (match_score IS NULL OR (match_score BETWEEN 0 AND 100)),
  source text NOT NULL DEFAULT 'Company Career Site',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 21. notifications (user-scoped system & milestone alerts)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  route text NOT NULL DEFAULT '/dashboard',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 22. audit_logs (immutable security & governance trail)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Indexes for query performance
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_skill_evidence_user ON public.skill_evidence(user_id);
CREATE INDEX IF NOT EXISTS idx_platform_connections_user ON public.platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user ON public.certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_user ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_internships_user ON public.internships(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_sessions_user_date ON public.activity_sessions(user_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_job_roles_company ON public.job_roles(company_id);
CREATE INDEX IF NOT EXISTS idx_salary_records_role_city ON public.salary_records(role_title, city);
CREATE INDEX IF NOT EXISTS idx_questions_assessment ON public.questions(assessment_id, order_index);
CREATE INDEX IF NOT EXISTS idx_submissions_user ON public.submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_results_user ON public.assessment_results(user_id, graded_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_plans_user ON public.learning_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_tasks_plan ON public.learning_tasks(plan_id);
CREATE INDEX IF NOT EXISTS idx_learning_tasks_user ON public.learning_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_user ON public.resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user_stage ON public.job_applications(user_id, stage);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_time ON public.audit_logs(actor_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Updated-at trigger & auth provisioning triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, 'Student'), '@', 1)),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role text;
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND auth.uid() IS NOT NULL THEN
    SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
    IF COALESCE(caller_role, 'student') <> 'admin' THEN
      RAISE EXCEPTION 'Only administrators may modify profile roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_non_admin_role_change();

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'skill_evidence', 'platform_connections', 'certificates',
    'projects', 'internships', 'companies', 'job_roles', 'assessments',
    'learning_plans', 'learning_tasks', 'resumes', 'job_applications'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;
