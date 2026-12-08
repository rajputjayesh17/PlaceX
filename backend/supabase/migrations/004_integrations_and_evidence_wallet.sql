-- PlacementIQ / PlaceX — 004 Student Profile Enhancements, 11 Platform Integrations & Evidence Wallet

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS target_companies text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS technical_skills text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.platform_connections
  DROP CONSTRAINT IF EXISTS platform_connections_platform_check;

ALTER TABLE public.platform_connections
  ADD CONSTRAINT platform_connections_platform_check
  CHECK (
    platform IN (
      'leetcode',
      'geeksforgeeks',
      'codeforces',
      'github',
      'gitlab',
      'coursera',
      'udemy',
      'nptel',
      'exusskills',
      'linkedin',
      'internshala',
      'portfolio'
    )
  );

ALTER TABLE public.platform_connections
  ADD COLUMN IF NOT EXISTS connection_status text NOT NULL DEFAULT 'connected'
    CHECK (connection_status IN ('connected', 'sync_error', 'disconnected', 'manual_only')),
  ADD COLUMN IF NOT EXISTS capability_mode text NOT NULL DEFAULT 'url_upload_import_only'
    CHECK (capability_mode IN ('official_public_api', 'oauth_or_token_api', 'url_upload_import_only')),
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'unverified', 'manually_submitted', 'imported')),
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS sync_error text,
  ADD COLUMN IF NOT EXISTS limitations_note text;

ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'manually_submitted'
    CHECK (verification_status IN ('verified', 'unverified', 'manually_submitted', 'imported')),
  ADD COLUMN IF NOT EXISTS source_platform text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS file_name text,
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS file_size_bytes integer CHECK (file_size_bytes IS NULL OR (file_size_bytes >= 0 AND file_size_bytes <= 5242880));

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'manually_submitted'
    CHECK (verification_status IN ('verified', 'unverified', 'manually_submitted', 'imported')),
  ADD COLUMN IF NOT EXISTS source_platform text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS analysis_json jsonb;

ALTER TABLE public.internships
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'manually_submitted'
    CHECK (verification_status IN ('verified', 'unverified', 'manually_submitted', 'imported')),
  ADD COLUMN IF NOT EXISTS source_platform text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

ALTER TABLE public.skill_evidence
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'manually_submitted'
    CHECK (verification_status IN ('verified', 'unverified', 'manually_submitted', 'imported')),
  ADD COLUMN IF NOT EXISTS source_platform text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;
