import { Router, Response } from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

/**
 * GET /drives
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { department, jobType, minCgpa, search, activeOnly } = req.query;
  const userId = req.user?.id;

  try {
    const admin = getSupabaseAdminClient();
    let query = admin
      .from('placement_drives')
      .select('*, companies(*)')
      .order('created_at', { ascending: false });

    if (activeOnly === 'true') {
      query = query.eq('is_active', true);
    }
    if (jobType && jobType !== 'All') {
      query = query.eq('job_type', jobType as string);
    }
    if (department && department !== 'All') {
      query = query.contains('eligible_departments', [department as string]);
    }
    if (minCgpa) {
      const parsedCgpa = parseFloat(minCgpa as string);
      if (!isNaN(parsedCgpa)) {
        query = query.lte('min_cgpa', parsedCgpa);
      }
    }
    if (search) {
      query = query.ilike('job_title', `%${search}%`);
    }

    const { data: drives, error } = await query;
    if (error) throw error;

    // Fetch user bookmarks and applications
    let bookmarkedIds = new Set<string>();
    let appliedIds = new Set<string>();
    if (userId) {
      const [{ data: bmarks }, { data: apps }] = await Promise.all([
        admin.from('bookmarks').select('drive_id').eq('student_id', userId),
        admin.from('applications').select('drive_id').eq('student_id', userId)
      ]);
      if (bmarks) {
        bookmarkedIds = new Set(bmarks.map((b: any) => b.drive_id));
      }
      if (apps) {
        appliedIds = new Set(apps.map((a: any) => a.drive_id));
      }
    }

    const enriched = (drives || []).map((d: any) => ({
      ...d,
      isBookmarked: bookmarkedIds.has(d.id),
      hasApplied: appliedIds.has(d.id)
    }));

    res.json(enriched);
  } catch {
    res.status(500).json({ error: 'Failed to fetch placement drives' });
  }
});

/**
 * GET /drives/:id
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    const admin = getSupabaseAdminClient();
    const { data: drive, error } = await admin
      .from('placement_drives')
      .select('*, companies(*)')
      .eq('id', id)
      .single();

    if (error || !drive) {
      res.status(404).json({ error: 'Placement drive not found' });
      return;
    }

    let isBookmarked = false;
    let hasApplied = false;

    if (userId) {
      const { data: bm } = await admin
        .from('bookmarks')
        .select('id')
        .eq('drive_id', id)
        .eq('student_id', userId)
        .maybeSingle();
      isBookmarked = !!bm;

      const { data: app } = await admin
        .from('applications')
        .select('id, status')
        .eq('drive_id', id)
        .eq('student_id', userId)
        .maybeSingle();
      hasApplied = !!app;
    }

    res.json({
      ...drive,
      isBookmarked,
      hasApplied
    });
  } catch {
    res.status(500).json({ error: 'Failed to retrieve drive' });
  }
});

/**
 * POST /drives
 */
router.post('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const {
    companyId, company_id,
    jobTitle, job_title, title,
    jobDescription, job_description, roleDescription,
    responsibilities, qualifications,
    eligibleDepartments, eligible_departments,
    minCgpa, min_cgpa,
    requiredSkills, required_skills,
    ctc, packageLpa,
    location,
    jobType, job_type,
    applicationDeadline, application_deadline,
    openings,
    selectionProcess, selection_process, rounds,
    importantDates, important_dates,
    isActive, is_active
  } = req.body;

  const resolvedCompanyId = companyId || company_id;
  const resolvedJobTitle = (jobTitle || job_title || title || '').trim();
  const resolvedJobDescription = (jobDescription || job_description || roleDescription || '').trim();
  const resolvedCtc = ctc ?? packageLpa;
  const resolvedDeadline = applicationDeadline || application_deadline;
  const resolvedDepts = eligibleDepartments || eligible_departments;
  const resolvedLocation = (location || '').trim();

  if (
    !resolvedCompanyId ||
    !resolvedJobTitle ||
    !resolvedJobDescription ||
    resolvedCtc === undefined ||
    !resolvedDeadline ||
    !resolvedLocation ||
    !Array.isArray(resolvedDepts) ||
    resolvedDepts.length === 0
  ) {
    res.status(400).json({
      error: 'companyId, jobTitle, jobDescription, ctc, location, eligibleDepartments (non-empty array), and applicationDeadline are required'
    });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('placement_drives')
      .insert({
        company_id: resolvedCompanyId,
        job_title: resolvedJobTitle,
        job_description: resolvedJobDescription,
        responsibilities: responsibilities || [],
        qualifications: qualifications || [],
        eligible_departments: resolvedDepts,
        min_cgpa: minCgpa ?? min_cgpa ?? 6.0,
        required_skills: requiredSkills || required_skills || [],
        ctc: resolvedCtc,
        location: resolvedLocation,
        job_type: jobType || job_type || 'Full-time',
        application_deadline: resolvedDeadline,
        openings: openings ?? 1,
        selection_process: selectionProcess || selection_process || rounds || [],
        important_dates: importantDates || important_dates || [],
        is_active: isActive !== undefined ? isActive : (is_active !== undefined ? is_active : true)
      })
      .select('*, companies(*)')
      .single();

    if (error) {
      if (error.code === '23503') {
        res.status(404).json({ error: 'Referenced company not found' });
        return;
      }
      throw error;
    }
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to create placement drive' });
  }
});

/**
 * PATCH /drives/:id
 */
router.patch('/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const updatePayload: Record<string, any> = {};

    const fieldAliases: Record<string, string> = {
      companyId: 'company_id',
      company_id: 'company_id',
      jobTitle: 'job_title',
      job_title: 'job_title',
      title: 'job_title',
      jobDescription: 'job_description',
      job_description: 'job_description',
      roleDescription: 'job_description',
      responsibilities: 'responsibilities',
      qualifications: 'qualifications',
      eligibleDepartments: 'eligible_departments',
      eligible_departments: 'eligible_departments',
      minCgpa: 'min_cgpa',
      min_cgpa: 'min_cgpa',
      requiredSkills: 'required_skills',
      required_skills: 'required_skills',
      ctc: 'ctc',
      packageLpa: 'ctc',
      location: 'location',
      jobType: 'job_type',
      job_type: 'job_type',
      applicationDeadline: 'application_deadline',
      application_deadline: 'application_deadline',
      openings: 'openings',
      selectionProcess: 'selection_process',
      selection_process: 'selection_process',
      rounds: 'selection_process',
      importantDates: 'important_dates',
      important_dates: 'important_dates',
      isActive: 'is_active',
      is_active: 'is_active'
    };

    for (const [bodyKey, dbCol] of Object.entries(fieldAliases)) {
      if (req.body[bodyKey] !== undefined) {
        updatePayload[dbCol] = req.body[bodyKey];
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      res.status(400).json({ error: 'No valid placement drive fields provided for update' });
      return;
    }

    const { data, error } = await admin
      .from('placement_drives')
      .update(updatePayload)
      .eq('id', id)
      .select('*, companies(*)')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        res.status(404).json({ error: 'Placement drive not found' });
        return;
      }
      throw error;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update placement drive' });
  }
});

/**
 * DELETE /drives/:id
 */
router.delete('/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const { error } = await admin.from('placement_drives').delete().eq('id', id);
    if (error) {
      if (error.code === '23503') {
        res.status(409).json({ error: 'Cannot delete placement drive with existing applications or interviews' });
        return;
      }
      throw error;
    }
    res.json({ message: 'Drive deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete drive' });
  }
});

/**
 * PATCH /drives/:id/toggle-active
 */
router.patch('/:id/toggle-active', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const { data: drive } = await admin.from('placement_drives').select('is_active').eq('id', id).single();
    if (!drive) {
      res.status(404).json({ error: 'Drive not found' });
      return;
    }

    const { data, error } = await admin
      .from('placement_drives')
      .update({ is_active: !drive.is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to toggle active status', details: err.message });
  }
});

/**
 * POST /drives/:id/bookmark
 */
router.post('/:id/bookmark', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  try {
    const admin = getSupabaseAdminClient();
    const { data: existing } = await admin
      .from('bookmarks')
      .select('id')
      .eq('drive_id', id)
      .eq('student_id', userId)
      .maybeSingle();

    if (existing) {
      const { error: delErr } = await admin.from('bookmarks').delete().eq('id', existing.id);
      if (delErr) throw delErr;
      res.json({ bookmarked: false });
    } else {
      const { error: insErr } = await admin.from('bookmarks').insert({ drive_id: id, student_id: userId });
      if (insErr) {
        if (insErr.code === '23503') {
          res.status(404).json({ error: 'Placement drive not found' });
          return;
        }
        throw insErr;
      }
      res.json({ bookmarked: true });
    }
  } catch {
    res.status(500).json({ error: 'Failed to toggle bookmark' });
  }
});

export default router;
