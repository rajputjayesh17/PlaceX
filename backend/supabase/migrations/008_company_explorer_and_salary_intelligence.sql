-- PlacementIQ / PlaceX — 008 Company Explorer & Salary Intelligence Schema Extensions

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Product-Based Companies'
    CHECK (
      category IN (
        'Premium Product Companies',
        'Product-Based Companies',
        'Mid-Sized Technology Companies',
        'IT Services Companies',
        'Consulting Companies',
        'Startups'
      )
    ),
  ADD COLUMN IF NOT EXISTS industry text NOT NULL DEFAULT 'Software & Technology',
  ADD COLUMN IF NOT EXISTS locations text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS fresher_eligibility_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS assessment_topics text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS application_url text;

ALTER TABLE public.salary_records
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'Student Reported',
  ADD COLUMN IF NOT EXISTS compensation_type text NOT NULL DEFAULT 'CTC (Fixed + Variable + Equity)',
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified', 'unverified', 'sample_reference'));
