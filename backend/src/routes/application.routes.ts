import { Router, Response } from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

const VALID_APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected'
] as const;

/**
 * GET /applications
 * Admin & placement officer view of all applications.
 */
router.get('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { driveId, status } = req.query;

  try {
    const admin = getSupabaseAdminClient();
    let query = admin
      .from('applications')
      .select(`
        *,
        placement_drives (
          id, job_title, ctc, job_type, application_deadline,
          companies (id, name, logo_url)
        ),
        profiles:student_id (
          id, name, email, student_id, department, graduation_year, cgpa, phone, resume_url
        ),
        application_status_history (*)
      `)
      .order('applied_date', { ascending: false });

    if (driveId) query = query.eq('drive_id', driveId as string);
    if (status && status !== 'All') query = query.eq('status', status as string);

    const { data, error } = await query;
    if (error) throw error;

    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

/**
 * GET /applications/my
 * Current authenticated student's applications.
 */
router.get('/my', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.user!.id;

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('applications')
      .select(`
        *,
        placement_drives (
          id, job_title, ctc, job_type, application_deadline,
          companies (id, name, logo_url, headquarters)
        ),
        application_status_history (*)
      `)
      .eq('student_id', studentId)
      .order('applied_date', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch your applications' });
  }
});

/**
 * GET /applications/:id
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const isAdmin = ['admin', 'placement_officer'].includes(req.user?.role || '');

  try {
    const admin = getSupabaseAdminClient();
    const { data: application, error } = await admin
      .from('applications')
      .select(`
        *,
        placement_drives (
          id, job_title, ctc, job_type, application_deadline,
          companies (id, name, logo_url)
        ),
        profiles:student_id (*),
        application_status_history (*),
        interviews (*)
      `)
      .eq('id', id)
      .single();

    if (error || !application) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    if (!isAdmin && application.student_id !== userId) {
      res.status(403).json({ error: 'Forbidden: Cannot view another student application' });
      return;
    }

    res.json(application);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve application' });
  }
});

/**
 * POST /applications
 * Student application submission with complete eligibility and duplicate checks.
 */
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { driveId, notes } = req.body;
  // Derive student ID strictly from verified JWT, never from req.body
  const studentId = req.user!.id;

  if (!driveId) {
    res.status(400).json({ error: 'Placement drive ID is required' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();

    // 1. Fetch placement drive details
    const { data: drive, error: driveErr } = await admin
      .from('placement_drives')
      .select('*, companies(name)')
      .eq('id', driveId)
      .single();

    if (driveErr || !drive) {
      res.status(404).json({ error: 'Placement drive not found' });
      return;
    }

    if (!drive.is_active) {
      res.status(400).json({ error: 'This placement drive is no longer active' });
      return;
    }

    if (new Date(drive.application_deadline) < new Date()) {
      res.status(400).json({ error: 'Application deadline has passed' });
      return;
    }

    // 2. Fetch student profile
    const { data: student, error: studentErr } = await admin
      .from('profiles')
      .select('id, cgpa, department')
      .eq('id', studentId)
      .single();

    if (studentErr || !student) {
      res.status(404).json({ error: 'Student profile not found' });
      return;
    }

    // 3. Server-side eligibility validation (mirrored by tr_validate_application DB trigger)
    const studentCgpa = parseFloat(String(student.cgpa ?? 0));
    const minCgpa = parseFloat(String(drive.min_cgpa ?? 0));
    const studentDept = student.department || '';

    if (studentCgpa < minCgpa) {
      res.status(400).json({
        error: `Ineligible: Minimum CGPA required is ${minCgpa}. Your CGPA is ${studentCgpa}.`
      });
      return;
    }

    if (Array.isArray(drive.eligible_departments) && drive.eligible_departments.length > 0) {
      if (!studentDept || !drive.eligible_departments.includes(studentDept)) {
        res.status(400).json({
          error: `Ineligible: Department ${studentDept || 'Not Specified'} is not eligible for this drive.`
        });
        return;
      }
    }

    // 4. Check for duplicate application
    const { data: existingApp } = await admin
      .from('applications')
      .select('id')
      .eq('drive_id', driveId)
      .eq('student_id', studentId)
      .maybeSingle();

    if (existingApp) {
      res.status(409).json({ error: 'You have already applied for this placement drive' });
      return;
    }

    // 5. Insert Application (initial status must be 'Applied' per application_status_enum)
    const userClient = req.supabase || admin;
    const { data: newApp, error: insertErr } = await userClient
      .from('applications')
      .insert({
        drive_id: driveId,
        student_id: studentId,
        status: 'Applied',
        applied_date: new Date().toISOString().split('T')[0],
        notes: notes || null
      })
      .select()
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        res.status(409).json({ error: 'You have already applied for this placement drive' });
        return;
      }
      if (insertErr.message && (insertErr.message.includes('Eligibility failure') || insertErr.message.includes('Cannot apply'))) {
        res.status(400).json({ error: insertErr.message });
        return;
      }
      throw insertErr;
    }

    // 6. Record initial status history entry (tr_app_status_history fires on UPDATE only)
    await admin.from('application_status_history').insert({
      application_id: newApp.id,
      previous_status: null,
      new_status: 'Applied',
      stage: 'Application Submitted',
      stage_status: 'completed',
      changed_by: studentId,
      notes: 'Application submitted by student'
    });

    // 7. Create in-app Notification for student using exact schema columns (student_id, category)
    await admin.from('notifications').insert({
      student_id: studentId,
      title: 'Application Submitted',
      message: `Your application for ${drive.job_title} at ${drive.companies?.name || 'the company'} was successfully submitted.`,
      category: 'Application',
      link: '/student/applications'
    });

    res.status(201).json(newApp);
  } catch {
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

/**
 * PATCH /applications/:id/status
 * Admin / placement officer transitions application status.
 * Uses user-scoped Supabase client so auth.uid() is preserved in tr_app_status_history.
 */
router.patch('/:id/status', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status, notes } = req.body;

  if (!status || !VALID_APPLICATION_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_APPLICATION_STATUSES.join(', ')}` });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    // Fetch existing application
    const { data: existingApp, error: appErr } = await admin
      .from('applications')
      .select('id, status, student_id')
      .eq('id', id)
      .single();

    if (appErr || !existingApp) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const updateFields: Record<string, any> = {
      status,
      last_updated: new Date().toISOString()
    };
    if (notes !== undefined) {
      updateFields.notes = notes;
    }

    // Update via user-scoped client so tr_app_status_history attributes changed_by = auth.uid()
    // and automatically handles status history + Shortlisted/Interview Scheduled/Selected notifications.
    const { data: updated, error: updateErr } = await userClient
      .from('applications')
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();

    if (updateErr) throw updateErr;

    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update application status' });
  }
});

/**
 * PATCH /applications/bulk-status
 */
router.patch('/bulk-status', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { applicationIds, status, notes } = req.body;

  if (!Array.isArray(applicationIds) || applicationIds.length === 0 || !status) {
    res.status(400).json({ error: 'applicationIds array and status are required' });
    return;
  }

  if (!VALID_APPLICATION_STATUSES.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_APPLICATION_STATUSES.join(', ')}` });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();

    const updateFields: Record<string, any> = {
      status,
      last_updated: new Date().toISOString()
    };
    if (notes !== undefined) {
      updateFields.notes = notes;
    }

    // tr_app_status_history fires per updated row and records changed_by = auth.uid()
    const { data, error } = await userClient
      .from('applications')
      .update(updateFields)
      .in('id', applicationIds)
      .select('id');

    if (error) throw error;

    res.json({
      message: `Successfully updated ${(data || []).length} applications to ${status}`,
      updatedCount: (data || []).length
    });
  } catch {
    res.status(500).json({ error: 'Failed to bulk update status' });
  }
});

export default router;
