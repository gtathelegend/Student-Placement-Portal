import { Router, Response } from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

/**
 * GET /interviews
 * All interviews across campus for Admin & Placement Officers.
 */
router.get('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { status, date } = req.query;

  try {
    const admin = getSupabaseAdminClient();
    let query = admin
      .from('interviews')
      .select(`
        *,
        applications (
          id,
          placement_drives (id, job_title, ctc, companies (id, name, logo_url)),
          profiles:student_id (id, name, email, department, student_id, phone)
        )
      `)
      .order('date', { ascending: true })
      .order('time', { ascending: true });

    if (status && status !== 'All') query = query.eq('status', status as string);
    if (date) query = query.eq('date', date as string);

    const { data, error } = await query;
    if (error) throw error;

    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch interviews' });
  }
});

/**
 * GET /interviews/my
 * Current student's scheduled & completed interviews.
 */
router.get('/my', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.user!.id;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('interviews')
      .select(`
        *,
        applications (
          id,
          placement_drives (id, job_title, ctc, companies (id, name, logo_url, headquarters))
        )
      `)
      .eq('student_id', studentId)
      .order('date', { ascending: true })
      .order('time', { ascending: true });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch your interviews' });
  }
});

/**
 * GET /interviews/:id
 * Retrieve a specific interview (owner student or admin/placement_officer).
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const isStaff = ['admin', 'placement_officer'].includes(req.user?.role || '');

  try {
    const admin = getSupabaseAdminClient();
    const { data: interview, error } = await admin
      .from('interviews')
      .select(`
        *,
        applications (
          id,
          placement_drives (id, job_title, ctc, companies (id, name, logo_url, headquarters))
        )
      `)
      .eq('id', id)
      .single();

    if (error || !interview) {
      res.status(404).json({ error: 'Interview not found' });
      return;
    }

    if (!isStaff && interview.student_id !== userId) {
      res.status(403).json({ error: 'Forbidden: Cannot view another student interview' });
      return;
    }

    res.json(interview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve interview' });
  }
});

/**
 * POST /interviews
 * Admin or placement officer schedules an interview round.
 */
router.post('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const {
    applicationId,
    round, roundName,
    date, time, scheduledAt,
    mode,
    meetingLink, meeting_link,
    venue, location,
    feedback, notes
  } = req.body;

  const resolvedRound = (round || roundName || '').trim();
  let resolvedDate = date;
  let resolvedTime = time;

  // Support legacy scheduledAt ISO timestamp fallback if date/time not separately provided
  if ((!resolvedDate || !resolvedTime) && scheduledAt) {
    const parsed = new Date(scheduledAt);
    if (!isNaN(parsed.getTime())) {
      resolvedDate = resolvedDate || parsed.toISOString().split('T')[0];
      resolvedTime = resolvedTime || parsed.toISOString().split('T')[1].slice(0, 5);
    }
  }

  if (!applicationId || !resolvedRound || !resolvedDate || !resolvedTime) {
    res.status(400).json({ error: 'applicationId, round, date, and time are required' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    // Verify application and extract student_id & drive_id for composite FK integrity
    const { data: app, error: appErr } = await admin
      .from('applications')
      .select('id, student_id, drive_id')
      .eq('id', applicationId)
      .single();

    if (appErr || !app) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const { data: interview, error: insertErr } = await admin
      .from('interviews')
      .insert({
        application_id: app.id,
        student_id: app.student_id,
        drive_id: app.drive_id,
        round: resolvedRound,
        date: resolvedDate,
        time: resolvedTime,
        mode: mode || 'Online',
        meeting_link: meetingLink || meeting_link || null,
        venue: venue || location || null,
        status: 'Scheduled',
        feedback: feedback || notes || null
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    // Transition application status via user-scoped client so tr_app_status_history
    // records changed_by = auth.uid() and triggers the 'Interview Scheduled' notification.
    await userClient
      .from('applications')
      .update({
        status: 'Interview Scheduled',
        last_updated: new Date().toISOString()
      })
      .eq('id', applicationId);

    res.status(201).json(interview);
  } catch {
    res.status(500).json({ error: 'Failed to schedule interview' });
  }
});

/**
 * PATCH /interviews/:id
 */
router.patch('/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const updatePayload: Record<string, any> = {};

    const fieldAliases: Record<string, string> = {
      round: 'round',
      round_name: 'round',
      roundName: 'round',
      date: 'date',
      time: 'time',
      mode: 'mode',
      meeting_link: 'meeting_link',
      meetingLink: 'meeting_link',
      venue: 'venue',
      location: 'venue',
      status: 'status',
      feedback: 'feedback',
      notes: 'feedback'
    };

    for (const [bodyKey, dbCol] of Object.entries(fieldAliases)) {
      if (req.body[bodyKey] !== undefined) {
        updatePayload[dbCol] = req.body[bodyKey];
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      res.status(400).json({ error: 'No valid interview fields provided for update' });
      return;
    }

    const { data, error } = await admin
      .from('interviews')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        res.status(404).json({ error: 'Interview not found' });
        return;
      }
      throw error;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update interview' });
  }
});

export default router;
