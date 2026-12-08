-- PlacementIQ / PlaceX — 005 Active Learning Tracker (Extension Sync, Daily Goals & Analytics)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS daily_learning_goal_minutes integer NOT NULL DEFAULT 90
    CHECK (daily_learning_goal_minutes BETWEEN 10 AND 720);

ALTER TABLE public.activity_sessions
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'extension')),
  ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS duration_seconds integer CHECK (duration_seconds IS NULL OR (duration_seconds > 0 AND duration_seconds <= 86400)),
  ADD COLUMN IF NOT EXISTS client_session_id text,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS ended_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS idx_activity_sessions_user_client_id
  ON public.activity_sessions(user_id, client_session_id)
  WHERE client_session_id IS NOT NULL;
