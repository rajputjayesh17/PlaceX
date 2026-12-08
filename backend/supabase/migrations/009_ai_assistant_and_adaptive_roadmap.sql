-- PlacementIQ / PlaceX — 009 AI Career Assistant, Adaptive Roadmap & Resume-JD Schema Extensions

ALTER TABLE public.learning_plans
  ADD COLUMN IF NOT EXISTS target_company text,
  ADD COLUMN IF NOT EXISTS weekly_hours_available numeric(4,1) NOT NULL DEFAULT 14
    CHECK (weekly_hours_available > 0 AND weekly_hours_available <= 80),
  ADD COLUMN IF NOT EXISTS placement_deadline date,
  ADD COLUMN IF NOT EXISTS plan_config_json jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.learning_tasks
  ADD COLUMN IF NOT EXISTS task_type text NOT NULL DEFAULT 'dsa'
    CHECK (task_type IN ('dsa', 'development', 'course', 'revision', 'assessment', 'mock_interview', 'project')),
  ADD COLUMN IF NOT EXISTS week_number integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS scheduled_date date,
  ADD COLUMN IF NOT EXISTS missed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rescheduled_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS resource_url text,
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('critical', 'high', 'medium', 'low'));

ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS last_jd_text text,
  ADD COLUMN IF NOT EXISTS last_analysis_json jsonb;

CREATE TABLE IF NOT EXISTS public.ai_interaction_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interaction_type text NOT NULL CHECK (interaction_type IN ('career_assistant', 'adaptive_plan', 'resume_jd_analysis')),
  provider_mode text NOT NULL CHECK (provider_mode IN ('gemini_backend', 'openai_backend', 'grounded_deterministic')),
  injection_warnings_detected integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_interaction_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_interaction_logs_select ON public.ai_interaction_logs;
CREATE POLICY ai_interaction_logs_select ON public.ai_interaction_logs
  FOR SELECT USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS ai_interaction_logs_insert ON public.ai_interaction_logs;
CREATE POLICY ai_interaction_logs_insert ON public.ai_interaction_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
