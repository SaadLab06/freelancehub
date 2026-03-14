-- =============================================
-- KYC System Migration
-- Adds kyc_submissions, kyc_documents, kyc_notifications tables
-- Private kyc-documents storage bucket
-- Admin role added to users.role constraint
-- Approval trigger to update freelancer_profiles.is_kyc_verified
-- KYC-06 and KYC-07 (expiry/renewal) are explicitly NOT implemented
-- KYC is permanent — no expiry logic
-- =============================================

-- Add 'admin' to users.role CHECK constraint
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_check
  CHECK (role IN ('company', 'freelancer', 'admin'));

-- =============================================
-- KYC Submissions table
-- One record per freelancer — resubmissions update same record
-- =============================================
CREATE TABLE public.kyc_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  freelancer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'more_info_requested')),
  admin_notes TEXT,
  admin_checklist TEXT[] DEFAULT '{}',
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (freelancer_id)
);

-- =============================================
-- KYC Documents table
-- One document per type per submission
-- =============================================
CREATE TABLE public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID NOT NULL REFERENCES public.kyc_submissions(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('national_id_front', 'national_id_back', 'selfie')),
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  is_flagged BOOLEAN DEFAULT FALSE,
  flag_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (submission_id, document_type)
);

-- =============================================
-- KYC Notifications table
-- =============================================
CREATE TABLE public.kyc_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('kyc_approved', 'kyc_rejected', 'kyc_more_info', 'kyc_submitted')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RLS: Enable on all new tables
-- =============================================
ALTER TABLE public.kyc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_notifications ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS Policies: kyc_submissions
-- =============================================
CREATE POLICY "Freelancer can view own submission" ON public.kyc_submissions
  FOR SELECT USING (auth.uid() = freelancer_id);

CREATE POLICY "Freelancer can insert own submission" ON public.kyc_submissions
  FOR INSERT WITH CHECK (auth.uid() = freelancer_id);

CREATE POLICY "Freelancer can update own submission" ON public.kyc_submissions
  FOR UPDATE USING (auth.uid() = freelancer_id);

CREATE POLICY "Admin can view all submissions" ON public.kyc_submissions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin can update all submissions" ON public.kyc_submissions
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- =============================================
-- RLS Policies: kyc_documents
-- =============================================
CREATE POLICY "Freelancer can view own documents" ON public.kyc_documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.kyc_submissions
      WHERE id = submission_id AND freelancer_id = auth.uid()
    )
  );

CREATE POLICY "Freelancer can insert own documents" ON public.kyc_documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.kyc_submissions
      WHERE id = submission_id AND freelancer_id = auth.uid()
    )
  );

CREATE POLICY "Freelancer can update own documents" ON public.kyc_documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.kyc_submissions
      WHERE id = submission_id AND freelancer_id = auth.uid()
    )
  );

CREATE POLICY "Freelancer can delete own documents" ON public.kyc_documents
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.kyc_submissions
      WHERE id = submission_id AND freelancer_id = auth.uid()
    )
  );

CREATE POLICY "Admin can view all documents" ON public.kyc_documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- =============================================
-- RLS Policies: kyc_notifications
-- =============================================
CREATE POLICY "User can view own notifications" ON public.kyc_notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "User can update own notifications" ON public.kyc_notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- updated_at triggers
-- =============================================
CREATE TRIGGER kyc_submissions_updated_at BEFORE UPDATE ON public.kyc_submissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER kyc_documents_updated_at BEFORE UPDATE ON public.kyc_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- Trigger: auto-set is_kyc_verified on approval
-- When kyc_submissions.status changes to 'approved',
-- set freelancer_profiles.is_kyc_verified = TRUE
-- =============================================
CREATE OR REPLACE FUNCTION handle_kyc_approval()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.freelancer_profiles
    SET is_kyc_verified = TRUE, updated_at = NOW()
    WHERE user_id = NEW.freelancer_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER kyc_submission_approval
  AFTER UPDATE ON public.kyc_submissions
  FOR EACH ROW EXECUTE FUNCTION handle_kyc_approval();

-- =============================================
-- Supabase Storage: kyc-documents bucket (private)
-- Used for KYC identity documents — NOT publicly accessible
-- =============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kyc-documents',
  'kyc-documents',
  false,
  10485760, -- 10MB limit for high-res ID scans
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: authenticated freelancer can upload to their own folder
CREATE POLICY "Freelancers can upload their own KYC documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'kyc-documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: authenticated freelancer can update their own documents
CREATE POLICY "Freelancers can update their own KYC documents" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'kyc-documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: authenticated freelancer can delete their own documents
CREATE POLICY "Freelancers can delete their own KYC documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'kyc-documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage RLS: admin can read all KYC documents (NO public read policy)
CREATE POLICY "Admin can read all KYC documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'kyc-documents' AND
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Storage RLS: freelancer can read their own KYC documents
CREATE POLICY "Freelancers can read their own KYC documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'kyc-documents' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
