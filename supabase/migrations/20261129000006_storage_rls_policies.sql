-- ==============================================================================
-- Migration: 20261129000006_storage_rls_policies.sql
-- Description: Least-privilege Row-Level Security (RLS) policies on storage.objects
-- Project: CampusConnect – University Student Placement Portal
-- Target Buckets:
--   1. resumes       (private, 5 MB, PDF/DOCX)
--   2. avatars       (public read, 2 MB, PNG/JPEG/WebP)
--   3. company-logos (public read, 2 MB, PNG/JPEG/SVG/WebP)
-- ==============================================================================

-- Note: Row Level Security is already enabled on storage.objects by default in Supabase.
-- Omitting 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;' prevents ownership
-- errors when executed under the standard 'postgres' role in the Supabase SQL Editor.

-- ==============================================================================
-- 1. RESUMES BUCKET POLICIES (Strictly Private Access)
-- Folder Convention: resumes/{student_id}/{filename}
-- ==============================================================================

-- 1.1 SELECT Policy: Students can view/download only their own resume files.
-- Admins and Placement Officers can view all resumes for recruitment evaluation.
DROP POLICY IF EXISTS "resumes_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "resumes_owner_and_admin_read" ON storage.objects;
CREATE POLICY "resumes_select_policy" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

-- 1.2 INSERT Policy: Students can upload only into their own user folder.
-- Admins and Placement Officers may upload on behalf of students if needed.
DROP POLICY IF EXISTS "resumes_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "resumes_owner_insert" ON storage.objects;
CREATE POLICY "resumes_insert_policy" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

-- 1.3 UPDATE Policy: Students can update/overwrite only files in their own folder.
DROP POLICY IF EXISTS "resumes_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "resumes_owner_update" ON storage.objects;
CREATE POLICY "resumes_update_policy" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  )
  WITH CHECK (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

-- 1.4 DELETE Policy: Students can delete only their own resume files.
DROP POLICY IF EXISTS "resumes_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "resumes_owner_delete" ON storage.objects;
CREATE POLICY "resumes_delete_policy" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'resumes' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin_or_officer()
    )
  );

-- ==============================================================================
-- 2. AVATARS BUCKET POLICIES (Public Read, Owner Write)
-- Folder Convention: avatars/{user_id}/{filename}
-- ==============================================================================

-- 2.1 SELECT Policy: Anyone (anon or authenticated) can view avatars across the portal.
DROP POLICY IF EXISTS "avatars_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_select_policy" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'avatars');

-- 2.2 INSERT Policy: Authenticated users can upload only into their own folder.
DROP POLICY IF EXISTS "avatars_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_insert_policy" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  );

-- 2.3 UPDATE Policy: Authenticated users can update/replace only their own avatar files.
DROP POLICY IF EXISTS "avatars_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_update_policy" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'avatars' AND
    (auth.uid())::text = (storage.foldername(name))[1]
  );

-- 2.4 DELETE Policy: Authenticated users can delete their own avatar, or an admin can moderate.
DROP POLICY IF EXISTS "avatars_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_delete_policy" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1] OR
      public.is_admin()
    )
  );

-- ==============================================================================
-- 3. COMPANY-LOGOS BUCKET POLICIES (Public Read, Admin/Officer Write)
-- Folder Convention: company-logos/{company_id}/{filename} or company-logos/{filename}
-- ==============================================================================

-- 3.1 SELECT Policy: Public read access for logos displayed on drives and directory.
DROP POLICY IF EXISTS "company_logos_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "logos_public_read" ON storage.objects;
CREATE POLICY "company_logos_select_policy" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'company-logos');

-- 3.2 INSERT Policy: Only Admins and Placement Officers may upload company logos.
DROP POLICY IF EXISTS "company_logos_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "logos_admin_insert" ON storage.objects;
CREATE POLICY "company_logos_insert_policy" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );

-- 3.3 UPDATE Policy: Only Admins and Placement Officers may update company logos.
DROP POLICY IF EXISTS "company_logos_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "logos_admin_update" ON storage.objects;
CREATE POLICY "company_logos_update_policy" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  )
  WITH CHECK (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );

-- 3.4 DELETE Policy: Only Admins and Placement Officers may delete company logos.
DROP POLICY IF EXISTS "company_logos_delete_policy" ON storage.objects;
DROP POLICY IF EXISTS "logos_admin_delete" ON storage.objects;
CREATE POLICY "company_logos_delete_policy" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'company-logos' AND
    public.is_admin_or_officer()
  );
