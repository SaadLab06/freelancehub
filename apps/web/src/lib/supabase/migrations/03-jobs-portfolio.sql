-- Phase 3: Job Listings & Search — Schema Migration
-- Tables: job_listings, screening_questions, job_bookmarks, portfolio_projects, portfolio_attachments

-- ============================================================
-- ENUMS / TYPES (using TEXT with CHECK constraints per project pattern)
-- ============================================================

-- ============================================================
-- TABLE: job_listings
-- ============================================================
CREATE TABLE IF NOT EXISTS job_listings (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          UUID NOT NULL REFERENCES company_profiles(id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  description         TEXT NOT NULL,
  job_type            TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'draft',
  slug                TEXT UNIQUE NOT NULL,
  skills              TEXT[] DEFAULT '{}',
  country             TEXT DEFAULT 'Algeria',

  -- Fixed-price fields
  budget_amount       NUMERIC,
  deadline            DATE,
  milestones          JSONB DEFAULT '[]',

  -- Hourly fields
  hourly_rate_min     NUMERIC,
  hourly_rate_max     NUMERIC,
  hours_per_week      INTEGER,
  estimated_duration  TEXT,

  -- Monthly salary fields
  monthly_rate        NUMERIC,
  contract_duration   TEXT,
  trial_period_days   INTEGER,

  published_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT job_listings_title_length   CHECK (char_length(title) >= 3 AND char_length(title) <= 100),
  CONSTRAINT job_listings_job_type_valid CHECK (job_type IN ('fixed_price', 'hourly', 'monthly_salary')),
  CONSTRAINT job_listings_status_valid   CHECK (status IN ('draft', 'published', 'closed'))
);

-- ============================================================
-- TABLE: screening_questions
-- ============================================================
CREATE TABLE IF NOT EXISTS screening_questions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id          UUID NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  question_text   TEXT NOT NULL,
  question_type   TEXT NOT NULL,
  options         JSONB,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT screening_questions_type_valid CHECK (question_type IN ('free_text', 'yes_no', 'multiple_choice'))
);

-- ============================================================
-- TABLE: job_bookmarks
-- ============================================================
CREATE TABLE IF NOT EXISTS job_bookmarks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id   UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  job_id          UUID NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT job_bookmarks_unique UNIQUE (freelancer_id, job_id)
);

-- ============================================================
-- TABLE: portfolio_projects
-- ============================================================
CREATE TABLE IF NOT EXISTS portfolio_projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id   UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  skills          TEXT[] DEFAULT '{}',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT portfolio_projects_title_length CHECK (char_length(title) >= 3 AND char_length(title) <= 100)
);

-- ============================================================
-- TABLE: portfolio_attachments
-- ============================================================
CREATE TABLE IF NOT EXISTS portfolio_attachments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  attachment_type  TEXT NOT NULL,
  storage_path     TEXT,
  url              TEXT,
  file_name        TEXT,
  file_size        INTEGER,
  mime_type        TEXT,
  sort_order       INTEGER NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT portfolio_attachments_type_valid CHECK (attachment_type IN ('image', 'pdf', 'link'))
);

-- ============================================================
-- UPDATED_AT TRIGGER (reuse pattern for tables with updated_at)
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER job_listings_updated_at
  BEFORE UPDATE ON job_listings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER portfolio_projects_updated_at
  BEFORE UPDATE ON portfolio_projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- INDEXES
-- ============================================================

-- job_listings
CREATE INDEX IF NOT EXISTS idx_job_listings_company_id     ON job_listings (company_id);
CREATE INDEX IF NOT EXISTS idx_job_listings_status_pub_at  ON job_listings (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_listings_slug           ON job_listings (slug);

-- screening_questions
CREATE INDEX IF NOT EXISTS idx_screening_questions_job_id  ON screening_questions (job_id, sort_order);

-- job_bookmarks
CREATE INDEX IF NOT EXISTS idx_job_bookmarks_freelancer    ON job_bookmarks (freelancer_id);
CREATE INDEX IF NOT EXISTS idx_job_bookmarks_job           ON job_bookmarks (job_id);

-- portfolio_projects
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_freelancer ON portfolio_projects (freelancer_id, sort_order);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE job_listings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE screening_questions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_bookmarks        ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_projects   ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_attachments ENABLE ROW LEVEL SECURITY;

-- --------------------
-- job_listings policies
-- --------------------

-- Public read for published jobs
CREATE POLICY "job_listings_public_read"
  ON job_listings FOR SELECT
  USING (status = 'published');

-- Company owner can read all their own jobs (including drafts/closed)
CREATE POLICY "job_listings_company_read_own"
  ON job_listings FOR SELECT
  USING (
    company_id IN (
      SELECT id FROM company_profiles WHERE user_id = auth.uid()
    )
  );

-- Company owner can insert jobs
CREATE POLICY "job_listings_company_insert"
  ON job_listings FOR INSERT
  WITH CHECK (
    company_id IN (
      SELECT id FROM company_profiles WHERE user_id = auth.uid()
    )
  );

-- Company owner can update their own jobs
CREATE POLICY "job_listings_company_update"
  ON job_listings FOR UPDATE
  USING (
    company_id IN (
      SELECT id FROM company_profiles WHERE user_id = auth.uid()
    )
  );

-- Company owner can delete their own jobs
CREATE POLICY "job_listings_company_delete"
  ON job_listings FOR DELETE
  USING (
    company_id IN (
      SELECT id FROM company_profiles WHERE user_id = auth.uid()
    )
  );

-- --------------------
-- screening_questions policies
-- --------------------

-- Public read for screening questions of published jobs
CREATE POLICY "screening_questions_public_read"
  ON screening_questions FOR SELECT
  USING (
    job_id IN (
      SELECT id FROM job_listings WHERE status = 'published'
    )
  );

-- Company owner can read screening questions for their own jobs
CREATE POLICY "screening_questions_company_read_own"
  ON screening_questions FOR SELECT
  USING (
    job_id IN (
      SELECT jl.id FROM job_listings jl
      JOIN company_profiles cp ON cp.id = jl.company_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- Company owner can insert screening questions for their own jobs
CREATE POLICY "screening_questions_company_insert"
  ON screening_questions FOR INSERT
  WITH CHECK (
    job_id IN (
      SELECT jl.id FROM job_listings jl
      JOIN company_profiles cp ON cp.id = jl.company_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- Company owner can update screening questions for their own jobs
CREATE POLICY "screening_questions_company_update"
  ON screening_questions FOR UPDATE
  USING (
    job_id IN (
      SELECT jl.id FROM job_listings jl
      JOIN company_profiles cp ON cp.id = jl.company_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- Company owner can delete screening questions for their own jobs
CREATE POLICY "screening_questions_company_delete"
  ON screening_questions FOR DELETE
  USING (
    job_id IN (
      SELECT jl.id FROM job_listings jl
      JOIN company_profiles cp ON cp.id = jl.company_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- --------------------
-- job_bookmarks policies
-- --------------------

-- Freelancer can read their own bookmarks
CREATE POLICY "job_bookmarks_freelancer_read"
  ON job_bookmarks FOR SELECT
  USING (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- Freelancer can insert their own bookmarks
CREATE POLICY "job_bookmarks_freelancer_insert"
  ON job_bookmarks FOR INSERT
  WITH CHECK (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- Freelancer can delete their own bookmarks
CREATE POLICY "job_bookmarks_freelancer_delete"
  ON job_bookmarks FOR DELETE
  USING (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- --------------------
-- portfolio_projects policies
-- --------------------

-- Public read
CREATE POLICY "portfolio_projects_public_read"
  ON portfolio_projects FOR SELECT
  USING (true);

-- Freelancer can insert their own portfolio projects
CREATE POLICY "portfolio_projects_freelancer_insert"
  ON portfolio_projects FOR INSERT
  WITH CHECK (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- Freelancer can update their own portfolio projects
CREATE POLICY "portfolio_projects_freelancer_update"
  ON portfolio_projects FOR UPDATE
  USING (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- Freelancer can delete their own portfolio projects
CREATE POLICY "portfolio_projects_freelancer_delete"
  ON portfolio_projects FOR DELETE
  USING (
    freelancer_id IN (
      SELECT id FROM freelancer_profiles WHERE user_id = auth.uid()
    )
  );

-- --------------------
-- portfolio_attachments policies
-- --------------------

-- Public read
CREATE POLICY "portfolio_attachments_public_read"
  ON portfolio_attachments FOR SELECT
  USING (true);

-- Freelancer can insert attachments for their own projects
CREATE POLICY "portfolio_attachments_freelancer_insert"
  ON portfolio_attachments FOR INSERT
  WITH CHECK (
    project_id IN (
      SELECT pp.id FROM portfolio_projects pp
      JOIN freelancer_profiles fp ON fp.id = pp.freelancer_id
      WHERE fp.user_id = auth.uid()
    )
  );

-- Freelancer can update attachments for their own projects
CREATE POLICY "portfolio_attachments_freelancer_update"
  ON portfolio_attachments FOR UPDATE
  USING (
    project_id IN (
      SELECT pp.id FROM portfolio_projects pp
      JOIN freelancer_profiles fp ON fp.id = pp.freelancer_id
      WHERE fp.user_id = auth.uid()
    )
  );

-- Freelancer can delete attachments for their own projects
CREATE POLICY "portfolio_attachments_freelancer_delete"
  ON portfolio_attachments FOR DELETE
  USING (
    project_id IN (
      SELECT pp.id FROM portfolio_projects pp
      JOIN freelancer_profiles fp ON fp.id = pp.freelancer_id
      WHERE fp.user_id = auth.uid()
    )
  );

-- ============================================================
-- STORAGE BUCKET: portfolio
-- ============================================================

-- Create portfolio storage bucket (public reads, authenticated uploads)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio',
  'portfolio',
  true,
  10485760, -- 10MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to portfolio bucket
CREATE POLICY "portfolio_authenticated_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'portfolio'
    AND auth.role() = 'authenticated'
  );

-- Allow public read of portfolio files
CREATE POLICY "portfolio_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio');

-- Allow users to update their own portfolio files
CREATE POLICY "portfolio_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'portfolio'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to delete their own portfolio files
CREATE POLICY "portfolio_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'portfolio'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
