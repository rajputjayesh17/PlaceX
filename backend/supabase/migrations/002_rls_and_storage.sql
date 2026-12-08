-- PlacementIQ / PlaceX — 002 Row Level Security (RLS) & Private Storage Policies

-- Helper function returning the authenticated user's role without triggering recursive RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'student');
$$;

-- Enable RLS on ALL 22 domain tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 1. profiles: Students see/edit only their own; Officers/Admins can inspect cohorts
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT USING (
    auth.uid() = id OR public.current_user_role() IN ('placement_officer', 'admin')
  );

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.current_user_role() = 'admin')
  WITH CHECK (auth.uid() = id OR public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Private student-owned tables: strict user_id = auth.uid() isolation
-- Officers/Admins can read verified academic metrics when authorized, never mutate student records
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'skill_evidence',
    'platform_connections',
    'certificates',
    'projects',
    'internships',
    'activity_sessions',
    'submissions',
    'assessment_results',
    'learning_plans',
    'learning_tasks',
    'resumes',
    'job_applications',
    'notifications'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_select ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_insert ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_update ON public.%I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_delete ON public.%I;', tbl, tbl);

    IF tbl IN ('resumes', 'notifications', 'job_applications', 'submissions', 'assessment_results', 'activity_sessions', 'learning_plans', 'learning_tasks') THEN
      -- Strictly private to the student (even placement officers do not read private resumes/applications/notifications directly via student RLS)
      EXECUTE format(
        'CREATE POLICY %I_select ON public.%I FOR SELECT USING (auth.uid() = user_id OR public.current_user_role() = ''admin'');',
        tbl, tbl
      );
    ELSE
      -- Portfolio/readiness evidence readable by owner, placement officers, and admins
      EXECUTE format(
        'CREATE POLICY %I_select ON public.%I FOR SELECT USING (auth.uid() = user_id OR public.current_user_role() IN (''placement_officer'', ''admin''));',
        tbl, tbl
      );
    END IF;

    EXECUTE format(
      'CREATE POLICY %I_insert ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_update ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_delete ON public.%I FOR DELETE USING (auth.uid() = user_id OR public.current_user_role() = ''admin'');',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- Catalog & Benchmark tables: readable by authenticated users, writable by officers/admins
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  cat_tbl text;
BEGIN
  FOREACH cat_tbl IN ARRAY ARRAY['skills', 'companies', 'job_roles', 'learning_resources']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_select ON public.%I;', cat_tbl, cat_tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_write ON public.%I;', cat_tbl, cat_tbl);

    EXECUTE format(
      'CREATE POLICY %I_select ON public.%I FOR SELECT USING (auth.role() = ''authenticated'');',
      cat_tbl, cat_tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_write ON public.%I FOR ALL USING (public.current_user_role() IN (''placement_officer'', ''admin'')) WITH CHECK (public.current_user_role() IN (''placement_officer'', ''admin''));',
      cat_tbl, cat_tbl
    );
  END LOOP;
END;
$$;

-- salary_records: authenticated users can read; officers/admins or contributor can insert
DROP POLICY IF EXISTS salary_records_select ON public.salary_records;
CREATE POLICY salary_records_select ON public.salary_records
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS salary_records_insert ON public.salary_records;
CREATE POLICY salary_records_insert ON public.salary_records
  FOR INSERT WITH CHECK (
    public.current_user_role() IN ('placement_officer', 'admin')
    OR (auth.uid() = submitted_by AND verified = false)
  );

DROP POLICY IF EXISTS salary_records_modify ON public.salary_records;
CREATE POLICY salary_records_modify ON public.salary_records
  FOR UPDATE USING (public.current_user_role() IN ('placement_officer', 'admin'))
  WITH CHECK (public.current_user_role() IN ('placement_officer', 'admin'));

DROP POLICY IF EXISTS salary_records_delete ON public.salary_records;
CREATE POLICY salary_records_delete ON public.salary_records
  FOR DELETE USING (public.current_user_role() IN ('placement_officer', 'admin'));

-- assessments & questions: students see published assessments; officers/admins manage all
DROP POLICY IF EXISTS assessments_select ON public.assessments;
CREATE POLICY assessments_select ON public.assessments
  FOR SELECT USING (
    (auth.role() = 'authenticated' AND is_published = true)
    OR public.current_user_role() IN ('placement_officer', 'admin')
  );

DROP POLICY IF EXISTS assessments_write ON public.assessments;
CREATE POLICY assessments_write ON public.assessments
  FOR ALL USING (public.current_user_role() IN ('placement_officer', 'admin'))
  WITH CHECK (public.current_user_role() IN ('placement_officer', 'admin'));

-- questions: keep raw table restricted to officers/admins/service_role so students cannot query answer keys directly;
-- expose safe view `questions_public` without `correct_option_index` and `explanation`
DROP POLICY IF EXISTS questions_admin_officer_only ON public.questions;
CREATE POLICY questions_admin_officer_only ON public.questions
  FOR ALL USING (public.current_user_role() IN ('placement_officer', 'admin'))
  WITH CHECK (public.current_user_role() IN ('placement_officer', 'admin'));

CREATE OR REPLACE VIEW public.questions_public AS
SELECT id, assessment_id, prompt, options, points, order_index
FROM public.questions;

GRANT SELECT ON public.questions_public TO authenticated;

-- audit_logs: admin-only read; server writes via service role or authenticated insert restricted to actor
DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS audit_logs_insert_self ON public.audit_logs;
CREATE POLICY audit_logs_insert_self ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() = actor_id OR public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Private Supabase Storage Buckets & Per-User Object Policies
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('resumes', 'resumes', false, 5242880, ARRAY['application/pdf']),
  ('certificates', 'certificates', false, 5242880, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS storage_resumes_owner_all ON storage.objects;
CREATE POLICY storage_resumes_owner_all ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS storage_certificates_owner_all ON storage.objects;
CREATE POLICY storage_certificates_owner_all ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'certificates' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'certificates' AND (storage.foldername(name))[1] = auth.uid()::text);
