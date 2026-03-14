-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User profiles (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('company', 'freelancer')),
  email_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Company profiles
CREATE TABLE public.company_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  siret TEXT NOT NULL UNIQUE,
  industry TEXT,
  description TEXT,
  logo_url TEXT,
  slug TEXT NOT NULL UNIQUE,
  is_profile_complete BOOLEAN DEFAULT FALSE,
  job_postings_count INTEGER DEFAULT 0,
  hires_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Freelancer profiles
CREATE TABLE public.freelancer_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL DEFAULT 'Algeria',
  skills TEXT[] DEFAULT '{}',
  hourly_rate NUMERIC(10, 2),
  bio TEXT,
  avatar_url TEXT,
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'not_available')),
  is_kyc_verified BOOLEAN DEFAULT FALSE,
  is_profile_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Skills reference table (predefined skills list)
CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  category TEXT
);

-- Seed basic skills
INSERT INTO public.skills (name, category) VALUES
  ('JavaScript', 'Frontend'), ('TypeScript', 'Frontend'), ('React', 'Frontend'),
  ('Next.js', 'Frontend'), ('Vue.js', 'Frontend'), ('Angular', 'Frontend'),
  ('Node.js', 'Backend'), ('Python', 'Backend'), ('PHP', 'Backend'),
  ('Laravel', 'Backend'), ('Django', 'Backend'), ('PostgreSQL', 'Database'),
  ('MySQL', 'Database'), ('MongoDB', 'Database'), ('Redis', 'Database'),
  ('Docker', 'DevOps'), ('AWS', 'DevOps'), ('Figma', 'Design'),
  ('UI/UX Design', 'Design'), ('Graphic Design', 'Design'),
  ('SEO', 'Marketing'), ('Content Writing', 'Writing'),
  ('Arabic', 'Language'), ('French', 'Language'), ('English', 'Language');

-- RLS: Enable on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own record" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own record" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for company_profiles
CREATE POLICY "Company owners can manage their profile" ON public.company_profiles
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Public can read company profiles (limited fields)" ON public.company_profiles
  FOR SELECT USING (is_profile_complete = TRUE);

-- RLS Policies for freelancer_profiles
CREATE POLICY "Freelancer owners can manage their profile" ON public.freelancer_profiles
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Public can read KYC-verified freelancer profiles" ON public.freelancer_profiles
  FOR SELECT USING (is_kyc_verified = TRUE);

-- RLS Policies for skills (read-only for all authenticated users)
CREATE POLICY "Anyone can read skills" ON public.skills
  FOR SELECT USING (TRUE);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER company_profiles_updated_at BEFORE UPDATE ON public.company_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER freelancer_profiles_updated_at BEFORE UPDATE ON public.freelancer_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create user record on auth.users insert (via trigger)
CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'role', 'freelancer'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_auth_user();

-- =============================================
-- Supabase Storage: avatars bucket
-- Used for company logos (Plan 04) and freelancer profile photos (Plan 05)
-- =============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: authenticated users can upload to their own folder
CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: authenticated users can update/delete their own avatar
CREATE POLICY "Users can update their own avatar" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own avatar" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: bucket is public — anyone can read avatars
CREATE POLICY "Public can read avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
