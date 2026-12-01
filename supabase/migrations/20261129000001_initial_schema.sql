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
