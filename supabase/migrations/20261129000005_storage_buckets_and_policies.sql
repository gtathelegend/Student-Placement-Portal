-- Migration: 20261129000005_storage_buckets_and_policies.sql
-- Description: Storage buckets setup (resumes, company-logos, avatars) and bucket RLS policies

-- 1. Create Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'resumes',
    'resumes',
    FALSE,
    5242880, -- 5 MB
    ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  ),
  (
    'company-logos',
    'company-logos',
    TRUE,
    2097152, -- 2 MB
    ARRAY['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
  ),
  (
    'avatars',
    'avatars',
    TRUE,
    2097152, -- 2 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage RLS Policies for resumes Bucket (Strict Private Access)
DROP POLICY IF EXISTS "resumes_owner_and_admin_read" ON storage.objects;
CREATE POLICY "resumes_owner_and_admin_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

DROP POLICY IF EXISTS "resumes_owner_insert" ON storage.objects;
CREATE POLICY "resumes_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'resumes' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "resumes_owner_update" ON storage.objects;
CREATE POLICY "resumes_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'resumes' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "resumes_owner_delete" ON storage.objects;
CREATE POLICY "resumes_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'resumes' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  );

-- 3. Storage RLS Policies for company-logos Bucket (Public Read, Admin Write)
DROP POLICY IF EXISTS "logos_public_read" ON storage.objects;
CREATE POLICY "logos_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'company-logos');

DROP POLICY IF EXISTS "logos_admin_insert" ON storage.objects;
CREATE POLICY "logos_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );

DROP POLICY IF EXISTS "logos_admin_update" ON storage.objects;
CREATE POLICY "logos_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );

DROP POLICY IF EXISTS "logos_admin_delete" ON storage.objects;
CREATE POLICY "logos_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );

-- 4. Storage RLS Policies for avatars Bucket (Public Read, Owner/Admin Write)
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );
