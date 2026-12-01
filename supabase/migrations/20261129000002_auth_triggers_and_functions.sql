-- Migration: 20261129000002_auth_triggers_and_functions.sql
-- Description: Authentication synchronization, security helper functions, updated_at automation, and profile completion triggers
-- Security: Explicit search_path hardened against search path hijacking

-- 1. Updated_at Trigger Function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

-- Attach set_updated_at to mutable tables
DO $$ BEGIN
  CREATE TRIGGER tr_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_student_projects_updated_at BEFORE UPDATE ON public.student_projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_placement_drives_updated_at BEFORE UPDATE ON public.placement_drives FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_interviews_updated_at BEFORE UPDATE ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_portal_settings_updated_at BEFORE UPDATE ON public.portal_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Security Definer Helper Functions for RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_placement_officer()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'placement_officer'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_admin_or_officer()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND (role = 'admin' OR role = 'placement_officer')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

-- Revoke public execute rights and grant only to authenticated and service_role
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_placement_officer() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_placement_officer() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_admin_or_officer() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin_or_officer() TO authenticated, service_role;

-- 3. Supabase Auth Registration Handler (Strict Student Default)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    name,
    email,
    role,
    student_id,
    university,
    placement_status,
    profile_completion
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'student', -- Strict enforcement: Public registrations are ALWAYS student
    NEW.raw_user_meta_data->>'studentId',
    'Vivekananda Global University',
    'not_placed',
    50
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Trigger on auth.users after insert
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Dynamic Profile Completion Recalculation Trigger
CREATE OR REPLACE FUNCTION public.recalculate_profile_completion()
RETURNS TRIGGER AS $$
DECLARE
  target_student_id UUID;
  skill_count INT;
  project_count INT;
  cert_count INT;
  has_resume BOOLEAN;
  score INT := 50;
BEGIN
  IF TG_TABLE_NAME = 'profiles' THEN
    target_student_id := NEW.id;
  ELSE
    target_student_id := COALESCE(NEW.student_id, OLD.student_id);
  END IF;

  SELECT COUNT(*) INTO skill_count FROM public.student_skills WHERE student_id = target_student_id;
  SELECT COUNT(*) INTO project_count FROM public.student_projects WHERE student_id = target_student_id;
  SELECT COUNT(*) INTO cert_count FROM public.certifications WHERE student_id = target_student_id;
  SELECT (resume_url IS NOT NULL AND resume_url != '') INTO has_resume FROM public.profiles WHERE id = target_student_id;

  IF skill_count >= 3 THEN score := score + 15; END IF;
  IF project_count >= 1 THEN score := score + 15; END IF;
  IF cert_count >= 1 THEN score := score + 10; END IF;
  IF has_resume THEN score := score + 10; END IF;

  IF score > 100 THEN score := 100; END IF;

  UPDATE public.profiles
  SET profile_completion = score
  WHERE id = target_student_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DO $$ BEGIN
  CREATE TRIGGER tr_skills_profile_calc AFTER INSERT OR DELETE ON public.student_skills FOR EACH ROW EXECUTE FUNCTION public.recalculate_profile_completion();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_projects_profile_calc AFTER INSERT OR DELETE ON public.student_projects FOR EACH ROW EXECUTE FUNCTION public.recalculate_profile_completion();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER tr_certs_profile_calc AFTER INSERT OR DELETE ON public.certifications FOR EACH ROW EXECUTE FUNCTION public.recalculate_profile_completion();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
