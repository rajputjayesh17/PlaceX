-- PlacementIQ / PlaceX — 006 Internal Assessment Engine & Isolated Coding Execution Schema

ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS assessment_type text NOT NULL DEFAULT 'mixed'
    CHECK (assessment_type IN ('mcq', 'coding', 'mixed', 'debugging')),
  ADD COLUMN IF NOT EXISTS is_practice_simulation boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS simulation_label text;

ALTER TABLE public.questions
  ALTER COLUMN options DROP NOT NULL,
  ALTER COLUMN correct_option_index DROP NOT NULL;

ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS question_type text NOT NULL DEFAULT 'mcq'
    CHECK (question_type IN ('mcq', 'coding', 'debugging')),
  ADD COLUMN IF NOT EXISTS topic text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'Intermediate'
    CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  ADD COLUMN IF NOT EXISTS input_format text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS output_format text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS constraints_text text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS examples_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS starter_code_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS sample_test_cases_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS hidden_test_cases_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS time_limit_seconds numeric(4,2) NOT NULL DEFAULT 2.0,
  ADD COLUMN IF NOT EXISTS memory_limit_kb integer NOT NULL DEFAULT 128000;

-- Refresh student-safe public view excluding hidden test cases, answer keys, and explanations
DROP VIEW IF EXISTS public.questions_public;
CREATE VIEW public.questions_public AS
SELECT
  id,
  assessment_id,
  question_type,
  topic,
  difficulty,
  prompt,
  options,
  input_format,
  output_format,
  constraints_text,
  examples_json,
  starter_code_json,
  sample_test_cases_json,
  time_limit_seconds,
  memory_limit_kb,
  points,
  order_index
FROM public.questions;

GRANT SELECT ON public.questions_public TO authenticated;

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS source_code text,
  ADD COLUMN IF NOT EXISTS execution_mode text NOT NULL DEFAULT 'mcq'
    CHECK (execution_mode IN ('mcq', 'judge0_isolated', 'demo_mode')),
  ADD COLUMN IF NOT EXISTS execution_results_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS runtime_ms integer,
  ADD COLUMN IF NOT EXISTS memory_kb integer,
  ADD COLUMN IF NOT EXISTS passed_cases integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_cases integer NOT NULL DEFAULT 0;
