-- ==============================================================================
-- CampusConnect — Clean Master Database Migration & Seed Data
-- ==============================================================================
-- Generated on: 2026-11-29T17:24:53.880Z
-- Target: Supabase PostgreSQL (PostgreSQL 15+)
-- Storage buckets are created and managed via the Supabase Storage API.
-- ==============================================================================


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- SOURCE: supabase/migrations/20261129000001_initial_schema.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- Migration: 20261129000001_initial_schema.sql
-- Description: Core extensions, enumerations, and 16 normalized tables for CampusConnect

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Define Custom Enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'placement_officer', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE placement_status_enum AS ENUM ('not_placed', 'applied', 'shortlisted', 'placed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE job_type_enum AS ENUM ('Full-time', 'Internship', 'Part-time', 'Contract');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE application_status_enum AS ENUM (
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE stage_status_enum AS ENUM ('completed', 'current', 'pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE interview_mode_enum AS ENUM ('Online', 'In-person', 'Hybrid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE interview_status_enum AS ENUM ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_category_enum AS ENUM ('Announcement', 'Application', 'Interview', 'Drive', 'Deadline');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE announcement_category_enum AS ENUM ('General', 'Placement Drive', 'Interview', 'Important Notice');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE announcement_priority_enum AS ENUM ('High', 'Medium', 'Low');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE target_audience_enum AS ENUM ('All', 'Students', 'Specific Department');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE skill_category_enum AS ENUM ('skill', 'language', 'framework', 'tool');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Core Tables

-- Table 1: profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'student',
  student_id VARCHAR(50) UNIQUE, -- College Roll Number (e.g. '24CSA2BC172')
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  dob DATE,
  address TEXT,
  university VARCHAR(255) NOT NULL DEFAULT 'Vivekananda Global University',
  course VARCHAR(100),
  department VARCHAR(100),
  specialization VARCHAR(100),
  semester SMALLINT DEFAULT 1 CHECK (semester >= 1 AND semester <= 12),
  cgpa NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (cgpa >= 0.00 AND cgpa <= 10.00),
  tenth_percent NUMERIC(4, 2) DEFAULT 0.00 CHECK (tenth_percent >= 0.00 AND tenth_percent <= 100.00),
  twelfth_percent NUMERIC(4, 2) DEFAULT 0.00 CHECK (twelfth_percent >= 0.00 AND twelfth_percent <= 100.00),
  graduation_year INTEGER NOT NULL DEFAULT 2027,
  resume_url TEXT,
  profile_completion SMALLINT NOT NULL DEFAULT 50 CHECK (profile_completion >= 0 AND profile_completion <= 100),
  placement_status placement_status_enum NOT NULL DEFAULT 'not_placed',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_graduation_year ON public.profiles(graduation_year);
CREATE INDEX IF NOT EXISTS idx_profiles_cgpa ON public.profiles(cgpa);
CREATE INDEX IF NOT EXISTS idx_profiles_placement_status ON public.profiles(placement_status);

-- Table 2: skills
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  category skill_category_enum NOT NULL DEFAULT 'skill',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category);
CREATE INDEX IF NOT EXISTS idx_skills_name ON public.skills(name);

-- Table 3: student_skills
CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_skill UNIQUE (student_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_student_skills_student ON public.student_skills(student_id);
CREATE INDEX IF NOT EXISTS idx_student_skills_skill ON public.student_skills(skill_id);

-- Table 4: student_projects
CREATE TABLE IF NOT EXISTS public.student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_projects_student ON public.student_projects(student_id);

-- Table 5: certifications
CREATE TABLE IF NOT EXISTS public.certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  issue_date DATE NOT NULL,
  credential_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certifications_student ON public.certifications(student_id);

-- Table 6: experiences
CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization VARCHAR(255) NOT NULL,
  role VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiences_student ON public.experiences(student_id);

-- Table 7: companies
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  industry VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  website VARCHAR(255),
  headquarters VARCHAR(255),
  contact_email VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255) NOT NULL,
  logo VARCHAR(10) NOT NULL,
  logo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_companies_industry ON public.companies(industry);
CREATE INDEX IF NOT EXISTS idx_companies_name ON public.companies(name);

-- Table 8: placement_drives
CREATE TABLE IF NOT EXISTS public.placement_drives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  job_title VARCHAR(255) NOT NULL,
  job_description TEXT NOT NULL,
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  qualifications TEXT[] NOT NULL DEFAULT '{}',
  eligible_departments TEXT[] NOT NULL,
  min_cgpa NUMERIC(3, 2) NOT NULL DEFAULT 6.00 CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  ctc NUMERIC(5, 2) NOT NULL CHECK (ctc >= 0.00), -- LPA
  location VARCHAR(255) NOT NULL,
  job_type job_type_enum NOT NULL DEFAULT 'Full-time',
  application_deadline TIMESTAMPTZ NOT NULL,
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings >= 1),
  selection_process TEXT[] NOT NULL DEFAULT '{}',
  important_dates JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  applications_count INTEGER NOT NULL DEFAULT 0 CHECK (applications_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_placement_drives_company ON public.placement_drives(company_id);
CREATE INDEX IF NOT EXISTS idx_placement_drives_active ON public.placement_drives(is_active);
CREATE INDEX IF NOT EXISTS idx_placement_drives_deadline ON public.placement_drives(application_deadline);
CREATE INDEX IF NOT EXISTS idx_placement_drives_min_cgpa ON public.placement_drives(min_cgpa);

-- Table 9: bookmarks
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_drive_bookmark UNIQUE (student_id, drive_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_student ON public.bookmarks(student_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_drive ON public.bookmarks(drive_id);

-- Table 10: applications
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE RESTRICT,
  status application_status_enum NOT NULL DEFAULT 'Applied',
  applied_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_drive_application UNIQUE (student_id, drive_id),
  CONSTRAINT uq_application_composite UNIQUE (id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_student ON public.applications(student_id);
CREATE INDEX IF NOT EXISTS idx_applications_drive ON public.applications(drive_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_applied_date ON public.applications(applied_date);

-- Table 11: application_status_history
CREATE TABLE IF NOT EXISTS public.application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  previous_status application_status_enum,
  new_status application_status_enum NOT NULL,
  stage VARCHAR(100) NOT NULL,
  stage_status stage_status_enum NOT NULL DEFAULT 'completed',
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_history_app ON public.application_status_history(application_id);
CREATE INDEX IF NOT EXISTS idx_app_history_created_at ON public.application_status_history(created_at);

-- Table 12: interviews
CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL,
  student_id UUID NOT NULL,
  drive_id UUID NOT NULL REFERENCES public.placement_drives(id) ON DELETE RESTRICT,
  round VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  time VARCHAR(50) NOT NULL,
  mode interview_mode_enum NOT NULL DEFAULT 'Online',
  meeting_link TEXT,
  venue TEXT,
  status interview_status_enum NOT NULL DEFAULT 'Scheduled',
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_interview_application_student FOREIGN KEY (application_id, student_id)
    REFERENCES public.applications(id, student_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interviews_student ON public.interviews(student_id);
CREATE INDEX IF NOT EXISTS idx_interviews_application ON public.interviews(application_id);
CREATE INDEX IF NOT EXISTS idx_interviews_drive ON public.interviews(drive_id);
CREATE INDEX IF NOT EXISTS idx_interviews_status ON public.interviews(status);
CREATE INDEX IF NOT EXISTS idx_interviews_date ON public.interviews(date);

-- Table 13: notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category notification_category_enum NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_student ON public.notifications(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at);

-- Table 14: announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category announcement_category_enum NOT NULL DEFAULT 'General',
  priority announcement_priority_enum NOT NULL DEFAULT 'Medium',
  target_audience target_audience_enum NOT NULL DEFAULT 'All',
  department VARCHAR(100),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  author VARCHAR(255) NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON public.announcements(published_at);
CREATE INDEX IF NOT EXISTS idx_announcements_priority ON public.announcements(priority);
CREATE INDEX IF NOT EXISTS idx_announcements_category ON public.announcements(category);

-- Table 15: audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(100) NOT NULL,
  payload JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at);

-- Table 16: portal_settings
CREATE TABLE IF NOT EXISTS public.portal_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1), -- Singleton record
  university_name VARCHAR(255) NOT NULL DEFAULT 'Vivekananda Global University',
  location VARCHAR(255) NOT NULL DEFAULT 'Jaipur, Rajasthan',
  website VARCHAR(255) NOT NULL DEFAULT 'https://vgu.ac.in',
  placement_email VARCHAR(255) NOT NULL DEFAULT 'placement@vgu.ac.in',
  academic_year VARCHAR(50) NOT NULL DEFAULT '2026–27',
  min_cgpa NUMERIC(3, 2) NOT NULL DEFAULT 6.00 CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
  max_backlogs INTEGER NOT NULL DEFAULT 0 CHECK (max_backlogs >= 0),
  placement_season_start DATE NOT NULL DEFAULT '2026-11-01',
  placement_season_end DATE NOT NULL DEFAULT '2027-04-30',
  allow_multiple_offers BOOLEAN NOT NULL DEFAULT FALSE,
  send_email_on_application BOOLEAN NOT NULL DEFAULT TRUE,
  send_email_on_shortlist BOOLEAN NOT NULL DEFAULT TRUE,
  send_email_on_interview BOOLEAN NOT NULL DEFAULT TRUE,
  send_sms_reminders BOOLEAN NOT NULL DEFAULT FALSE,
  daily_digest BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- SOURCE: supabase/migrations/20261129000002_auth_triggers_and_functions.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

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


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- SOURCE: supabase/migrations/20261129000003_business_rules_and_history.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- Migration: 20261129000003_business_rules_and_history.sql
-- Description: Business rules enforcement, application eligibility validation, status audit logging, and automated notifications
-- Security: Explicit search_path hardened against search path hijacking

-- 1. Validate Application Submission Eligibility Trigger
CREATE OR REPLACE FUNCTION public.validate_application_submission()
RETURNS TRIGGER AS $$
DECLARE
  drive_record RECORD;
  student_record RECORD;
BEGIN
  -- Fetch target drive
  SELECT id, is_active, application_deadline, min_cgpa, eligible_departments, company_id
  INTO drive_record
  FROM public.placement_drives
  WHERE id = NEW.drive_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Placement drive not found.';
  END IF;

  -- 1. Active check
  IF drive_record.is_active = FALSE THEN
    RAISE EXCEPTION 'Cannot apply: This placement drive is currently inactive or closed.';
  END IF;

  -- 2. Deadline check
  IF drive_record.application_deadline < NOW() THEN
    RAISE EXCEPTION 'Cannot apply: The application deadline for this drive has already passed.';
  END IF;

  -- Fetch student profile
  SELECT id, cgpa, department, course
  INTO student_record
  FROM public.profiles
  WHERE id = NEW.student_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student profile not found.';
  END IF;

  -- 3. CGPA check
  IF student_record.cgpa < drive_record.min_cgpa THEN
    RAISE EXCEPTION 'Eligibility failure: Your current CGPA (%) is below the minimum required CGPA (%) for this drive.',
      student_record.cgpa, drive_record.min_cgpa;
  END IF;

  -- 4. Department check
  IF student_record.department IS NULL OR NOT (student_record.department = ANY(drive_record.eligible_departments)) THEN
    RAISE EXCEPTION 'Eligibility failure: Your department (%) is not eligible for this drive.',
      COALESCE(student_record.department, 'Not Specified');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_validate_application ON public.applications;
CREATE TRIGGER tr_validate_application
  BEFORE INSERT ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.validate_application_submission();

-- 2. Synchronize Placement Drive Applications Count
CREATE OR REPLACE FUNCTION public.sync_drive_applications_count()
RETURNS TRIGGER AS $$
DECLARE
  target_drive_id UUID;
BEGIN
  target_drive_id := COALESCE(NEW.drive_id, OLD.drive_id);
  
  UPDATE public.placement_drives
  SET applications_count = (
    SELECT COUNT(*) FROM public.applications WHERE drive_id = target_drive_id
  )
  WHERE id = target_drive_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_sync_drive_apps_count ON public.applications;
CREATE TRIGGER tr_sync_drive_apps_count
  AFTER INSERT OR DELETE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.sync_drive_applications_count();

-- 3. Application Status History Logging & Automated Notifications Trigger
CREATE OR REPLACE FUNCTION public.log_application_status_change()
RETURNS TRIGGER AS $$
DECLARE
  stage_name VARCHAR(100);
  comp_name VARCHAR(255);
  drive_title VARCHAR(255);
BEGIN
  IF (OLD.status IS DISTINCT FROM NEW.status) THEN
    -- Map status to stage label
    stage_name := CASE NEW.status
      WHEN 'Applied' THEN 'Application Submitted'
      WHEN 'Under Review' THEN 'Resume Screening'
      WHEN 'Shortlisted' THEN 'Technical Assessment'
      WHEN 'Interview Scheduled' THEN 'Interview Round'
      WHEN 'Selected' THEN 'Offer Letter Issued'
      WHEN 'Rejected' THEN 'Final Status'
      ELSE 'Application Update'
    END;

    -- Record status transition audit
    INSERT INTO public.application_status_history (
      application_id,
      previous_status,
      new_status,
      stage,
      stage_status,
      changed_by,
      notes,
      created_at
    )
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      stage_name,
      'completed',
      auth.uid(),
      NEW.notes,
      NOW()
    );

    -- Fetch company name and job title
    SELECT c.name, d.job_title INTO comp_name, drive_title
    FROM public.placement_drives d
    JOIN public.companies c ON c.id = d.company_id
    WHERE d.id = NEW.drive_id;

    -- Handle placement status update for student when Selected
    IF NEW.status = 'Selected' THEN
      UPDATE public.profiles
      SET placement_status = 'placed'
      WHERE id = NEW.student_id;

      INSERT INTO public.notifications (
        student_id,
        title,
        message,
        category,
        link,
        created_at
      )
      VALUES (
        NEW.student_id,
        'Congratulations! Offer Extended',
        format('You have received a formal offer for %s at %s!', drive_title, comp_name),
        'Application',
        '/student/applications',
        NOW()
      );
    ELSIF NEW.status = 'Shortlisted' THEN
      INSERT INTO public.notifications (
        student_id,
        title,
        message,
        category,
        link,
        created_at
      )
      VALUES (
        NEW.student_id,
        'Application Shortlisted',
        format('You have been shortlisted for %s at %s.', drive_title, comp_name),
        'Application',
        '/student/applications',
        NOW()
      );
    ELSIF NEW.status = 'Interview Scheduled' THEN
      INSERT INTO public.notifications (
        student_id,
        title,
        message,
        category,
        link,
        created_at
      )
      VALUES (
        NEW.student_id,
        'Interview Scheduled',
        format('An interview has been scheduled for your application to %s at %s.', drive_title, comp_name),
        'Interview',
        '/student/interviews',
        NOW()
      );
    END IF;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_app_status_history ON public.applications;
CREATE TRIGGER tr_app_status_history
  AFTER UPDATE OF status ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.log_application_status_change();

-- 4. Prevent Unauthorized Role Modification
CREATE OR REPLACE FUNCTION public.prevent_role_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.role IS DISTINCT FROM NEW.role) THEN
    -- Only existing administrators can change roles
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Access denied: You do not possess administrative authorization to modify user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_prevent_role_mod ON public.profiles;
CREATE TRIGGER tr_prevent_role_mod
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_modification();

-- 5. Broadcast Announcement Notifications Trigger
CREATE OR REPLACE FUNCTION public.broadcast_announcement_notifications()
RETURNS TRIGGER AS $$
DECLARE
  msg_preview TEXT;
BEGIN
  msg_preview := CASE
    WHEN length(NEW.content) > 140 THEN substring(NEW.content from 1 for 140) || '...'
    ELSE NEW.content
  END;

  IF NEW.target_audience = 'All' OR NEW.target_audience = 'Students' THEN
    INSERT INTO public.notifications (student_id, title, message, category, link, created_at)
    SELECT
      p.id,
      NEW.title,
      msg_preview,
      'Announcement',
      '/student/notifications',
      NOW()
    FROM public.profiles p
    WHERE p.role = 'student';
  ELSIF NEW.target_audience = 'Specific Department' AND NEW.department IS NOT NULL THEN
    INSERT INTO public.notifications (student_id, title, message, category, link, created_at)
    SELECT
      p.id,
      NEW.title,
      msg_preview,
      'Announcement',
      '/student/notifications',
      NOW()
    FROM public.profiles p
    WHERE p.role = 'student' AND p.department = NEW.department;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_broadcast_announcements ON public.announcements;
CREATE TRIGGER tr_broadcast_announcements
  AFTER INSERT ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_announcement_notifications();


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- SOURCE: supabase/migrations/20261129000004_row_level_security.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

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


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- SOURCE: supabase/seed.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- ==============================================================================
-- CampusConnect: Development Seed Data
-- ENVIRONMENT: Development & Staging Only
-- NOTE: Do NOT execute in Production. All data herein is mock/sample data.
-- ==============================================================================

-- 1. Portal Settings (Singleton Initialization)
INSERT INTO public.portal_settings (
  id,
  university_name,
  location,
  website,
  placement_email,
  academic_year,
  min_cgpa,
  max_backlogs,
  placement_season_start,
  placement_season_end,
  allow_multiple_offers,
  send_email_on_application,
  send_email_on_shortlist,
  send_email_on_interview,
  send_sms_reminders,
  daily_digest
)
VALUES (
  1,
  'Vivekananda Global University',
  'Jaipur, Rajasthan',
  'https://vgu.ac.in',
  'placement@vgu.ac.in',
  '2026–27',
  6.00,
  0,
  '2026-11-01',
  '2027-04-30',
  FALSE,
  TRUE,
  TRUE,
  TRUE,
  FALSE,
  TRUE
)
ON CONFLICT (id) DO UPDATE SET
  university_name = EXCLUDED.university_name,
  academic_year = EXCLUDED.academic_year;

-- 2. Skills Reference Taxonomy
INSERT INTO public.skills (name, category)
VALUES
  -- Languages
  ('TypeScript', 'language'),
  ('JavaScript', 'language'),
  ('Python', 'language'),
  ('Java', 'language'),
  ('C++', 'language'),
  ('SQL', 'language'),
  ('HTML5/CSS3', 'language'),
  ('Go', 'language'),
  ('Rust', 'language'),
  
  -- Frameworks & Libraries
  ('Angular', 'framework'),
  ('React', 'framework'),
  ('Node.js', 'framework'),
  ('Express.js', 'framework'),
  ('NestJS', 'framework'),
  ('Tailwind CSS', 'framework'),
  ('Spring Boot', 'framework'),
  ('Django', 'framework'),
  ('FastAPI', 'framework'),
  
  -- Tools & Platforms
  ('Git & GitHub', 'tool'),
  ('Docker', 'tool'),
  ('Kubernetes', 'tool'),
  ('PostgreSQL', 'tool'),
  ('Supabase', 'tool'),
  ('AWS', 'tool'),
  ('Postman', 'tool'),
  ('Figma', 'tool'),
  ('Linux', 'tool'),
  
  -- Core Competencies
  ('Data Structures & Algorithms', 'skill'),
  ('Object-Oriented Programming', 'skill'),
  ('Database Management Systems', 'skill'),
  ('System Design', 'skill'),
  ('Computer Networks', 'skill'),
  ('Operating Systems', 'skill'),
  ('RESTful API Design', 'skill'),
  ('Agile / Scrum', 'skill')
ON CONFLICT (name) DO NOTHING;

-- 3. Recruiting Companies
INSERT INTO public.companies (
  id,
  name,
  industry,
  description,
  website,
  headquarters,
  contact_email,
  contact_person,
  logo,
  is_active
)
VALUES
  (
    'c1000000-0000-0000-0000-000000000001',
    'Google',
    'Technology',
    'Global technology leader specializing in internet-related services, search, cloud computing, artificial intelligence, and software.',
    'https://careers.google.com',
    'Mountain View, California',
    'university-recruiting@google.com',
    'Ananya Sen, Senior Campus Recruiter',
    'G',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000002',
    'Microsoft',
    'Technology',
    'Multinational corporation producing computer software, consumer electronics, personal computers, and cloud computing platforms.',
    'https://careers.microsoft.com',
    'Redmond, Washington',
    'campus-in@microsoft.com',
    'Karan Malhotra, Talent Acquisition Lead',
    'MS',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000003',
    'Amazon',
    'E-Commerce & Cloud',
    'Global e-commerce, cloud infrastructure (AWS), digital streaming, and artificial intelligence powerhouse.',
    'https://amazon.jobs',
    'Seattle, Washington',
    'university-ops@amazon.com',
    'Sneha Roy, University Recruiter',
    'AZ',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000004',
    'Tata Consultancy Services',
    'IT Services',
    'Leading global IT services, consulting, and business solutions provider with vast enterprise operations worldwide.',
    'https://tcs.com/careers',
    'Mumbai, Maharashtra',
    'campus.hiring@tcs.com',
    'Rajeev Nambiar, HR Director',
    'TCS',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000005',
    'Infosys',
    'IT Services',
    'Global leader in next-generation digital services and consulting, enabling clients across 56 countries to navigate their digital transformation.',
    'https://infosys.com/careers',
    'Bengaluru, Karnataka',
    'campus-connect@infosys.com',
    'Meera Krishnan, Lead Campus Programs',
    'INF',
    TRUE
  ),
  (
    'c1000000-0000-0000-0000-000000000006',
    'Wipro',
    'IT Services',
    'Prominent information technology, consulting, and business process services enterprise leveraging cognitive computing and cloud.',
    'https://wipro.com/careers',
    'Bengaluru, Karnataka',
    'campus.relations@wipro.com',
    'Siddharth Verma, Campus Lead',
    'WIP',
    TRUE
  )
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- 4. Placement Drives
INSERT INTO public.placement_drives (
  id,
  company_id,
  job_title,
  job_description,
  responsibilities,
  qualifications,
  eligible_departments,
  min_cgpa,
  required_skills,
  ctc,
  location,
  job_type,
  application_deadline,
  openings,
  selection_process,
  important_dates,
  is_active
)
VALUES
  (
    'd1000000-0000-0000-0000-000000000001',
    'c1000000-0000-0000-0000-000000000001',
    'Software Engineer – Early Career',
    'Join Google Engineering to build next-generation distributed systems, web services, and machine learning infrastructure impacting billions of global users.',
    ARRAY[
      'Design, develop, test, deploy, maintain, and enhance scalable software solutions.',
      'Collaborate with multidisciplinary engineering teams across continents.',
      'Optimize web and cloud services for maximum speed and scalability.'
    ],
    ARRAY[
      'BCA, B.Tech, or MCA graduating in 2027.',
      'Solid foundations in computer science, algorithms, and data structures.',
      'Experience in one or more general-purpose programming languages.'
    ],
    ARRAY['Computer Science', 'Information Technology'],
    7.50,
    ARRAY['TypeScript', 'Python', 'Data Structures & Algorithms', 'System Design'],
    32.00,
    'Bengaluru / Hyderabad',
    'Full-time',
    NOW() + INTERVAL '21 days',
    15,
    ARRAY['Online Coding Round (HackerEarth)', 'Technical Interview 1 (DSA)', 'Technical Interview 2 (System Design)', 'Googleyness & Leadership'],
    '[{"event": "Application Closes", "date": "2026-12-20"}, {"event": "Online Assessment", "date": "2026-12-22"}, {"event": "Final Interviews", "date": "2026-12-28"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000002',
    'c1000000-0000-0000-0000-000000000002',
    'Full Stack Software Engineer',
    'Develop high-throughput cloud microservices and responsive web applications on Microsoft Azure and modern web stacks.',
    ARRAY[
      'Build end-to-end full stack web platforms using modern TypeScript and cloud native patterns.',
      'Ensure high standards of software quality through automated CI/CD and comprehensive unit testing.'
    ],
    ARRAY[
      'Graduating batch of 2027.',
      'Strong grasp of web development (TypeScript, Angular/React, Node.js).',
      'No active academic backlogs.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics'],
    7.00,
    ARRAY['TypeScript', 'Angular', 'Node.js', 'PostgreSQL', 'Docker'],
    28.00,
    'Hyderabad / Noida',
    'Full-time',
    NOW() + INTERVAL '14 days',
    20,
    ARRAY['Online Assessment', 'Technical Round 1', 'Technical Round 2', 'AA (As-Appropriate) Interview'],
    '[{"event": "Registration Deadline", "date": "2026-12-14"}, {"event": "Codility Round", "date": "2026-12-16"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000003',
    'c1000000-0000-0000-0000-000000000003',
    'Cloud Support Associate',
    'Work alongside AWS solutions architects and customers troubleshooting complex cloud infrastructure, containers, and serverless environments.',
    ARRAY[
      'Troubleshoot cloud deployments, networking, and virtualization issues.',
      'Author technical runbooks and automate operational workflows.'
    ],
    ARRAY[
      'Bachelor degree in Computer Applications or Technology.',
      'Proficiency in Linux, networking, and script automation.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'],
    6.50,
    ARRAY['Linux', 'AWS', 'Python', 'Computer Networks'],
    16.00,
    'Bengaluru',
    'Full-time',
    NOW() + INTERVAL '10 days',
    25,
    ARRAY['Aptitude & Technical Assessment', 'Technical Interview', 'Managerial Interview'],
    '[{"event": "Deadline", "date": "2026-12-10"}]'::jsonb,
    TRUE
  ),
  (
    'd1000000-0000-0000-0000-000000000004',
    'c1000000-0000-0000-0000-000000000004',
    'Assistant System Engineer (Digital & Ninja)',
    'Enterprise scale application development, cloud modernization, data engineering, and business technology consulting.',
    ARRAY[
      'Implement enterprise software modules according to functional specifications.',
      'Participate in code reviews, bug fixes, and performance tuning.'
    ],
    ARRAY[
      'Graduating in 2027.',
      'Minimum 60% or 6.0 CGPA throughout 10th, 12th, and Degree.'
    ],
    ARRAY['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'],
    6.00,
    ARRAY['Java', 'SQL', 'Object-Oriented Programming', 'HTML5/CSS3'],
    7.50,
    'Pan India',
    'Full-time',
    NOW() + INTERVAL '30 days',
    100,
    ARRAY['TCS NQT (National Qualifier Test)', 'Technical Interview', 'HR Interview'],
    '[{"event": "NQT Exam", "date": "2027-01-05"}]'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Broadcast Announcements
INSERT INTO public.announcements (
  id,
  title,
  content,
  category,
  priority,
  target_audience,
  department,
  published_at,
  author
)
VALUES
  (
    'a1000000-0000-0000-0000-000000000001',
    'Annual Campus Recruitment Season 2026–27 Commences',
    'The University Central Placement Cell is pleased to announce the formal launch of the 2026–27 Placement Season. All pre-final year students are requested to complete their profile information, upload verified resumes, and keep check on drive notifications.',
    'General',
    'High',
    'All',
    NULL,
    NOW() - INTERVAL '5 days',
    'Dr. Rajan Mishra, Dean – Placement Cell'
  ),
  (
    'a1000000-0000-0000-0000-000000000002',
    'Google Campus Drive: Shortlisting Guidelines',
    'Candidates applying for Google Software Engineer positions must ensure their profiles demonstrate at least 3 verified technical skills and a minimum CGPA of 7.50. The online assessment link will be dispatched via registered university email.',
    'Placement Drive',
    'High',
    'Students',
    'Computer Science',
    NOW() - INTERVAL '2 days',
    'Placement Office Technical Committee'
  ),
  (
    'a1000000-0000-0000-0000-000000000003',
    'Resume Building & Technical Interview Masterclass',
    'A special industry prep session on System Design, Data Structures, and behavioral interviews will be conducted in the University Auditorium this Saturday from 10:00 AM to 1:00 PM.',
    'Important Notice',
    'Medium',
    'All',
    NULL,
    NOW() - INTERVAL '1 day',
    'Training & Placement Officer'
  )
ON CONFLICT (id) DO NOTHING;


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- PERMISSIONS & POSTGREST SCHEMA CACHE RELOAD
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
