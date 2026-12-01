-- Migration: 20261129000004_row_level_security.sql
-- Description: Comprehensive Row-Level Security (RLS) policies for all 16 public tables
-- Security: Non-recursive policies, explicit WITH CHECK clauses, and role-based privilege isolation

-- 1. Enable RLS on all 16 public tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;

-- 2. profiles Policies
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (public.is_admin()) OR 
    (auth.uid() = id AND role = 'student')
  );

DROP POLICY IF EXISTS "profiles_admin_insert" ON public.profiles;
CREATE POLICY "profiles_admin_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_officer());

-- 3. skills Policies
DROP POLICY IF EXISTS "skills_read_all" ON public.skills;
CREATE POLICY "skills_read_all" ON public.skills
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "skills_admin_manage" ON public.skills;
CREATE POLICY "skills_admin_manage" ON public.skills
  FOR ALL TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 4. student_skills Policies
DROP POLICY IF EXISTS "student_skills_select" ON public.student_skills;
CREATE POLICY "student_skills_select" ON public.student_skills
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "student_skills_modify" ON public.student_skills;
CREATE POLICY "student_skills_modify" ON public.student_skills
  FOR ALL TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer())
  WITH CHECK (auth.uid() = student_id OR public.is_admin_or_officer());

-- 5. student_projects, certifications, experiences Policies
DROP POLICY IF EXISTS "projects_select" ON public.student_projects;
CREATE POLICY "projects_select" ON public.student_projects
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "projects_modify" ON public.student_projects;
CREATE POLICY "projects_modify" ON public.student_projects
  FOR ALL TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer())
  WITH CHECK (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "certifications_select" ON public.certifications;
CREATE POLICY "certifications_select" ON public.certifications
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "certifications_modify" ON public.certifications;
CREATE POLICY "certifications_modify" ON public.certifications
  FOR ALL TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer())
  WITH CHECK (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "experiences_select" ON public.experiences;
CREATE POLICY "experiences_select" ON public.experiences
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "experiences_modify" ON public.experiences;
CREATE POLICY "experiences_modify" ON public.experiences
  FOR ALL TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer())
  WITH CHECK (auth.uid() = student_id OR public.is_admin_or_officer());

-- 6. companies Policies
DROP POLICY IF EXISTS "companies_read" ON public.companies;
CREATE POLICY "companies_read" ON public.companies
  FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "companies_admin_manage" ON public.companies;
CREATE POLICY "companies_admin_manage" ON public.companies
  FOR ALL TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 7. placement_drives Policies
DROP POLICY IF EXISTS "drives_read" ON public.placement_drives;
CREATE POLICY "drives_read" ON public.placement_drives
  FOR SELECT TO authenticated
  USING (is_active = TRUE OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "drives_admin_manage" ON public.placement_drives;
CREATE POLICY "drives_admin_manage" ON public.placement_drives
  FOR ALL TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 8. bookmarks Policies
DROP POLICY IF EXISTS "bookmarks_select" ON public.bookmarks;
CREATE POLICY "bookmarks_select" ON public.bookmarks
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "bookmarks_owner_all" ON public.bookmarks;
CREATE POLICY "bookmarks_owner_all" ON public.bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

-- 9. applications Policies
DROP POLICY IF EXISTS "applications_select" ON public.applications;
CREATE POLICY "applications_select" ON public.applications
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "applications_insert" ON public.applications;
CREATE POLICY "applications_insert" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "applications_update" ON public.applications;
CREATE POLICY "applications_update" ON public.applications
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 10. application_status_history Policies
DROP POLICY IF EXISTS "app_history_select" ON public.application_status_history;
CREATE POLICY "app_history_select" ON public.application_status_history
  FOR SELECT TO authenticated
  USING (
    public.is_admin_or_officer() OR
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_id AND a.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "app_history_insert" ON public.application_status_history;
CREATE POLICY "app_history_insert" ON public.application_status_history
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_officer());

-- 11. interviews Policies
DROP POLICY IF EXISTS "interviews_select" ON public.interviews;
CREATE POLICY "interviews_select" ON public.interviews
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

DROP POLICY IF EXISTS "interviews_admin_manage" ON public.interviews;
CREATE POLICY "interviews_admin_manage" ON public.interviews
  FOR ALL TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 12. notifications Policies
DROP POLICY IF EXISTS "notifications_owner_select" ON public.notifications;
CREATE POLICY "notifications_owner_select" ON public.notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "notifications_owner_update" ON public.notifications;
CREATE POLICY "notifications_owner_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "notifications_admin_insert" ON public.notifications;
CREATE POLICY "notifications_admin_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_officer());

DROP POLICY IF EXISTS "notifications_delete" ON public.notifications;
CREATE POLICY "notifications_delete" ON public.notifications
  FOR DELETE TO authenticated
  USING (auth.uid() = student_id OR public.is_admin_or_officer());

-- 13. announcements Policies
DROP POLICY IF EXISTS "announcements_select" ON public.announcements;
CREATE POLICY "announcements_select" ON public.announcements
  FOR SELECT TO authenticated
  USING (
    target_audience = 'All' OR
    public.is_admin_or_officer() OR
    (target_audience = 'Students') OR
    (target_audience = 'Specific Department' AND department = (SELECT department FROM public.profiles WHERE id = auth.uid()))
  );

DROP POLICY IF EXISTS "announcements_admin_manage" ON public.announcements;
CREATE POLICY "announcements_admin_manage" ON public.announcements
  FOR ALL TO authenticated
  USING (public.is_admin_or_officer())
  WITH CHECK (public.is_admin_or_officer());

-- 14. audit_logs Policies
DROP POLICY IF EXISTS "audit_logs_select" ON public.audit_logs;
CREATE POLICY "audit_logs_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "audit_logs_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_officer());

-- 15. portal_settings Policies
DROP POLICY IF EXISTS "portal_settings_read" ON public.portal_settings;
CREATE POLICY "portal_settings_read" ON public.portal_settings
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "portal_settings_admin_update" ON public.portal_settings;
CREATE POLICY "portal_settings_admin_update" ON public.portal_settings
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
