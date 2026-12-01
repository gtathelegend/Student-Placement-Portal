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
