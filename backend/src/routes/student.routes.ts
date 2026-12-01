import { Router, Response, NextFunction } from 'express';
import path from 'path';
import multer from 'multer';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);
const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_AVATAR_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const VALID_SKILL_CATEGORIES = new Set(['skill', 'language', 'framework', 'tool']);

const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_RESUME_MIME_TYPES.has(file.mimetype) && ALLOWED_RESUME_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOC/DOCX files with valid extensions are allowed'));
    }
  }
});

const avatarUpload = multer({
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_AVATAR_MIME_TYPES.has(file.mimetype) && ALLOWED_AVATAR_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPEG, and WebP images are allowed for avatars'));
    }
  }
});

function handleResumeUploadMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  upload.single('resume')(req, res, (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Invalid resume file' });
      return;
    }
    next();
  });
}

function handleAvatarUploadMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  avatarUpload.single('avatar')(req, res, (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Invalid avatar image' });
      return;
    }
    next();
  });
}

function canAccessStudent(req: AuthenticatedRequest, targetId: string): boolean {
  const isOwner = req.user?.id === targetId;
  const isStaff = ['admin', 'placement_officer'].includes(req.user?.role || '');
  return isOwner || isStaff;
}

function canModifyStudent(req: AuthenticatedRequest, targetId: string): boolean {
  const isOwner = req.user?.id === targetId;
  const isAdmin = req.user?.role === 'admin';
  return isOwner || isAdmin;
}

async function computeProfileCompletion(db: any, studentId: string, hasResumeOverride?: boolean): Promise<number> {
  const [{ count: skillCount }, { count: projectCount }, { count: certCount }, { data: profile }] = await Promise.all([
    db.from('student_skills').select('*', { count: 'exact', head: true }).eq('student_id', studentId),
    db.from('student_projects').select('*', { count: 'exact', head: true }).eq('student_id', studentId),
    db.from('certifications').select('*', { count: 'exact', head: true }).eq('student_id', studentId),
    db.from('profiles').select('resume_url').eq('id', studentId).single()
  ]);

  const hasResume = hasResumeOverride !== undefined
    ? hasResumeOverride
    : Boolean(profile?.resume_url && profile.resume_url !== '');

  let score = 50;
  if ((skillCount || 0) >= 3) score += 15;
  if ((projectCount || 0) >= 1) score += 15;
  if ((certCount || 0) >= 1) score += 10;
  if (hasResume) score += 10;
  return Math.min(100, score);
}

/**
 * GET /students
 * Searchable, filterable student table with pagination.
 */
router.get('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { page = '1', limit = '10', department, search, graduationYear } = req.query;
  const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  try {
    const admin = getSupabaseAdminClient();
    let query = admin
      .from('profiles')
      .select('*, student_skills(skills(name, category))', { count: 'exact' })
      .eq('role', 'student')
      .order('name', { ascending: true })
      .range(offset, offset + limitNum - 1);

    if (department && department !== 'All') {
      query = query.eq('department', department as string);
    }
    if (graduationYear && graduationYear !== 'All') {
      const yr = parseInt(graduationYear as string, 10);
      if (!isNaN(yr)) {
        query = query.eq('graduation_year', yr);
      }
    }
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    res.json({
      data: data || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limitNum)
      }
    });
  } catch {
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

/**
 * GET /students/export/csv
 */
router.get('/export/csv', authenticateToken, requireRole(['admin', 'placement_officer']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data: students, error } = await admin
      .from('profiles')
      .select('name, email, student_id, department, graduation_year, cgpa, phone, placement_status')
      .eq('role', 'student')
      .order('name', { ascending: true });

    if (error) throw error;

    const headers = 'Full Name,Email,Student ID,Department,Graduation Year,CGPA,Phone,Placement Status\n';
    const rows = (students || []).map((s: any) =>
      `"${s.name || ''}","${s.email || ''}","${s.student_id || ''}","${s.department || ''}",${s.graduation_year || ''},${s.cgpa ?? ''},"${s.phone || ''}","${s.placement_status || 'not_placed'}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students-export.csv"');
    res.send(headers + rows);
  } catch {
    res.status(500).json({ error: 'Failed to export CSV' });
  }
});

/**
 * GET /students/:id
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const isOwner = req.user?.id === id;
  const isAdmin = ['admin', 'placement_officer'].includes(req.user?.role || '');

  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Forbidden: Cannot access another student profile' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: student, error } = await admin
      .from('profiles')
      .select(`
        *,
        student_skills (
          id,
          skills (id, name, category)
        ),
        student_projects (*),
        certifications (*),
        experiences (*)
      `)
      .eq('id', id)
      .single();

    if (error || !student) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }

    res.json(student);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve student profile' });
  }
});

/**
 * PATCH /students/:id
 */
router.patch('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const updatePayload: Record<string, any> = {};

    // Map exact schema columns + safe camelCase/legacy aliases
    const fieldAliases: Record<string, string> = {
      name: 'name',
      full_name: 'name',
      fullName: 'name',
      phone: 'phone',
      dob: 'dob',
      address: 'address',
      university: 'university',
      course: 'course',
      department: 'department',
      specialization: 'specialization',
      semester: 'semester',
      current_semester: 'semester',
      cgpa: 'cgpa',
      tenth_percent: 'tenth_percent',
      tenth_percentage: 'tenth_percent',
      tenthPercent: 'tenth_percent',
      twelfth_percent: 'twelfth_percent',
      twelfth_percentage: 'twelfth_percent',
      twelfthPercent: 'twelfth_percent',
      graduation_year: 'graduation_year',
      graduationYear: 'graduation_year',
      avatar_url: 'avatar_url',
      avatarUrl: 'avatar_url'
    };

    for (const [bodyKey, dbCol] of Object.entries(fieldAliases)) {
      if (req.body[bodyKey] !== undefined) {
        updatePayload[dbCol] = req.body[bodyKey];
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      res.status(400).json({ error: 'No valid profile fields provided for update' });
      return;
    }

    const { data: updated, error } = await db
      .from('profiles')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        res.status(404).json({ error: 'Student not found' });
        return;
      }
      throw error;
    }
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update student profile' });
  }
});

/**
 * GET /students/:id/resume
 * Generates a fresh 1-hour signed URL for the student's private resume.
 */
router.get('/:id/resume', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canAccessStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot access another student resume' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: profile, error } = await admin
      .from('profiles')
      .select('resume_url')
      .eq('id', id)
      .single();

    if (error || !profile) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }

    if (!profile.resume_url) {
      res.status(404).json({ error: 'No resume uploaded for this student' });
      return;
    }

    const storagePath = profile.resume_url.startsWith('http')
      ? null
      : profile.resume_url;

    if (!storagePath) {
      res.json({ signedUrl: profile.resume_url });
      return;
    }

    const { data: signedData, error: signErr } = await admin.storage
      .from('resumes')
      .createSignedUrl(storagePath, 3600);

    if (signErr || !signedData) throw signErr;

    res.json({ path: storagePath, signedUrl: signedData.signedUrl });
  } catch {
    res.status(500).json({ error: 'Failed to generate resume download URL' });
  }
});

/**
 * POST /students/:id/resume
 */
router.post('/:id/resume', authenticateToken, handleResumeUploadMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot modify another student resume' });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: 'No resume file uploaded' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    // Fetch existing resume path to clean up orphaned file after successful replacement
    const { data: existingProfile } = await admin
      .from('profiles')
      .select('resume_url')
      .eq('id', id)
      .single();

    const oldPath = existingProfile?.resume_url && !existingProfile.resume_url.startsWith('http')
      ? existingProfile.resume_url
      : null;

    const ext = path.extname(req.file.originalname || '').toLowerCase().replace('.', '') ||
      (req.file.mimetype === 'application/pdf' ? 'pdf' : 'docx');
    const fileName = `${id}/resume-${Date.now()}.${ext}`;

    const { error: uploadErr } = await admin.storage
      .from('resumes')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true
      });

    if (uploadErr) throw uploadErr;

    const completion = await computeProfileCompletion(admin, id, true);

    // Persist permanent storage object path in profiles.resume_url (never an expiring signed URL)
    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ resume_url: fileName, profile_completion: completion })
      .eq('id', id);

    if (updateErr) throw updateErr;

    // Remove previous resume file if present and distinct
    if (oldPath && oldPath !== fileName && oldPath.startsWith(`${id}/`)) {
      await admin.storage.from('resumes').remove([oldPath]);
    }

    // Return a fresh 1-hour signed URL for immediate download/preview if needed
    const { data: signedData } = await admin.storage
      .from('resumes')
      .createSignedUrl(fileName, 3600);

    res.json({
      message: 'Resume uploaded successfully',
      path: fileName,
      signedUrl: signedData?.signedUrl || null,
      profile_completion: completion
    });
  } catch {
    res.status(500).json({ error: 'Failed to upload resume' });
  }
});

/**
 * DELETE /students/:id/resume
 */
router.delete('/:id/resume', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot delete another student resume' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('resume_url')
      .eq('id', id)
      .single();

    const oldPath = existingProfile?.resume_url && !existingProfile.resume_url.startsWith('http')
      ? existingProfile.resume_url
      : null;

    const completion = await computeProfileCompletion(admin, id, false);

    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ resume_url: null, profile_completion: completion })
      .eq('id', id);

    if (updateErr) throw updateErr;

    if (oldPath && oldPath.startsWith(`${id}/`)) {
      await admin.storage.from('resumes').remove([oldPath]);
    }

    res.json({ message: 'Resume deleted successfully', profile_completion: completion });
  } catch {
    res.status(500).json({ error: 'Failed to delete resume' });
  }
});

/**
 * POST /students/:id/avatar
 */
router.post('/:id/avatar', authenticateToken, handleAvatarUploadMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot modify another student avatar' });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: 'No avatar image uploaded' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('avatar_url')
      .eq('id', id)
      .single();

    const ext = path.extname(req.file.originalname || '').toLowerCase().replace('.', '') || 'png';
    const fileName = `${id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadErr } = await admin.storage
      .from('avatars')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true
      });

    if (uploadErr) throw uploadErr;

    const { data: publicData } = admin.storage.from('avatars').getPublicUrl(fileName);
    const avatarUrl = publicData.publicUrl;

    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', id);

    if (updateErr) throw updateErr;

    const oldUrl = existingProfile?.avatar_url || '';
    const marker = '/storage/v1/object/public/avatars/';
    if (oldUrl.includes(marker)) {
      const oldPath = oldUrl.split(marker)[1];
      if (oldPath && oldPath !== fileName && oldPath.startsWith(`${id}/`)) {
        await admin.storage.from('avatars').remove([oldPath]);
      }
    }

    res.json({ message: 'Avatar uploaded successfully', path: fileName, avatarUrl });
  } catch {
    res.status(500).json({ error: 'Failed to upload avatar' });
  }
});

/**
 * DELETE /students/:id/avatar
 */
router.delete('/:id/avatar', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot delete another student avatar' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('avatar_url')
      .eq('id', id)
      .single();

    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ avatar_url: null })
      .eq('id', id);

    if (updateErr) throw updateErr;

    const oldUrl = existingProfile?.avatar_url || '';
    const marker = '/storage/v1/object/public/avatars/';
    if (oldUrl.includes(marker)) {
      const oldPath = oldUrl.split(marker)[1];
      if (oldPath && oldPath.startsWith(`${id}/`)) {
        await admin.storage.from('avatars').remove([oldPath]);
      }
    }

    res.json({ message: 'Avatar removed successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to remove avatar' });
  }
});

// ============================================================================
// Skills Sub-Resource
// ============================================================================

/**
 * GET /students/:id/skills
 */
router.get('/:id/skills', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canAccessStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('student_skills')
      .select('id, student_id, skill_id, created_at, skills (id, name, category)')
      .eq('student_id', id)
      .order('created_at', { ascending: true });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch student skills' });
  }
});

/**
 * POST /students/:id/skills
 */
router.post('/:id/skills', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden: Cannot modify another student skills' });
    return;
  }

  const rawName = (req.body.name || req.body.skillName || '').trim();
  const rawCategory = (req.body.category || 'skill').trim().toLowerCase();
  const category = VALID_SKILL_CATEGORIES.has(rawCategory) ? rawCategory : 'skill';

  if (!rawName) {
    res.status(400).json({ error: 'Skill name is required' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const userClient = req.supabase || admin;

    // 1. Find or create skill in shared skills catalog
    let { data: skill } = await admin
      .from('skills')
      .select('id, name, category')
      .ilike('name', rawName)
      .maybeSingle();

    if (!skill) {
      const { data: createdSkill, error: createSkillErr } = await admin
        .from('skills')
        .insert({ name: rawName, category })
        .select('id, name, category')
        .single();

      if (createSkillErr) {
        if (createSkillErr.code === '23505') {
          const { data: retrySkill } = await admin
            .from('skills')
            .select('id, name, category')
            .ilike('name', rawName)
            .maybeSingle();
          skill = retrySkill;
        } else {
          throw createSkillErr;
        }
      } else {
        skill = createdSkill;
      }
    }

    if (!skill) {
      res.status(500).json({ error: 'Failed to resolve skill' });
      return;
    }

    // 2. Prevent duplicate student-skill associations
    const { data: existingLink } = await userClient
      .from('student_skills')
      .select('id')
      .eq('student_id', id)
      .eq('skill_id', skill.id)
      .maybeSingle();

    if (existingLink) {
      res.status(409).json({ error: 'This skill is already added to your profile' });
      return;
    }

    // 3. Insert association via user-scoped client (RLS: auth.uid() = student_id)
    const { data: inserted, error: linkErr } = await userClient
      .from('student_skills')
      .insert({ student_id: id, skill_id: skill.id })
      .select('id, student_id, skill_id, created_at, skills (id, name, category)')
      .single();

    if (linkErr) {
      if (linkErr.code === '23505') {
        res.status(409).json({ error: 'This skill is already added to your profile' });
        return;
      }
      throw linkErr;
    }

    res.status(201).json(inserted);
  } catch {
    res.status(500).json({ error: 'Failed to add skill' });
  }
});

/**
 * DELETE /students/:id/skills/:skillId
 */
router.delete('/:id/skills/:skillId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const skillId = String(req.params.skillId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('student_skills')
      .delete()
      .eq('student_id', id)
      .or(`id.eq.${skillId},skill_id.eq.${skillId}`)
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      res.status(404).json({ error: 'Skill association not found' });
      return;
    }

    res.json({ message: 'Skill removed successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to remove skill' });
  }
});

// ============================================================================
// Projects Sub-Resource
// ============================================================================

/**
 * GET /students/:id/projects
 */
router.get('/:id/projects', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canAccessStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('student_projects')
      .select('*')
      .eq('student_id', id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

/**
 * POST /students/:id/projects
 */
router.post('/:id/projects', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const technologies = Array.isArray(req.body.technologies) ? req.body.technologies : [];
  const link = req.body.link ? String(req.body.link).trim() : null;

  if (!title || !description) {
    res.status(400).json({ error: 'Project title and description are required' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('student_projects')
      .insert({
        student_id: id,
        title,
        description,
        technologies,
        link
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to create project' });
  }
});

/**
 * PATCH /students/:id/projects/:projectId
 */
router.patch('/:id/projects/:projectId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const projectId = String(req.params.projectId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const updatePayload: Record<string, any> = {};
  if (req.body.title !== undefined) updatePayload.title = String(req.body.title).trim();
  if (req.body.description !== undefined) updatePayload.description = String(req.body.description).trim();
  if (req.body.technologies !== undefined) updatePayload.technologies = Array.isArray(req.body.technologies) ? req.body.technologies : [];
  if (req.body.link !== undefined) updatePayload.link = req.body.link ? String(req.body.link).trim() : null;

  if (Object.keys(updatePayload).length === 0) {
    res.status(400).json({ error: 'No valid project fields provided' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('student_projects')
      .update(updatePayload)
      .eq('id', projectId)
      .eq('student_id', id)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update project' });
  }
});

/**
 * DELETE /students/:id/projects/:projectId
 */
router.delete('/:id/projects/:projectId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const projectId = String(req.params.projectId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('student_projects')
      .delete()
      .eq('id', projectId)
      .eq('student_id', id)
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ message: 'Project deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// ============================================================================
// Certifications Sub-Resource
// ============================================================================

/**
 * GET /students/:id/certifications
 */
router.get('/:id/certifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canAccessStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('certifications')
      .select('*')
      .eq('student_id', id)
      .order('issue_date', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch certifications' });
  }
});

/**
 * POST /students/:id/certifications
 */
router.post('/:id/certifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const name = (req.body.name || '').trim();
  const organization = (req.body.organization || '').trim();
  const issueDate = req.body.issueDate || req.body.issue_date;
  const credentialUrl = req.body.credentialUrl ?? req.body.credential_url ?? null;

  if (!name || !organization || !issueDate) {
    res.status(400).json({ error: 'Certification name, organization, and issueDate are required' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('certifications')
      .insert({
        student_id: id,
        name,
        organization,
        issue_date: issueDate,
        credential_url: credentialUrl || null
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to add certification' });
  }
});

/**
 * PATCH /students/:id/certifications/:certificationId
 */
router.patch('/:id/certifications/:certificationId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const certificationId = String(req.params.certificationId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const updatePayload: Record<string, any> = {};
  if (req.body.name !== undefined) updatePayload.name = String(req.body.name).trim();
  if (req.body.organization !== undefined) updatePayload.organization = String(req.body.organization).trim();
  if (req.body.issueDate !== undefined || req.body.issue_date !== undefined) {
    updatePayload.issue_date = req.body.issueDate ?? req.body.issue_date;
  }
  if (req.body.credentialUrl !== undefined || req.body.credential_url !== undefined) {
    updatePayload.credential_url = req.body.credentialUrl ?? req.body.credential_url ?? null;
  }

  if (Object.keys(updatePayload).length === 0) {
    res.status(400).json({ error: 'No valid certification fields provided' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('certifications')
      .update(updatePayload)
      .eq('id', certificationId)
      .eq('student_id', id)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: 'Certification not found' });
      return;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update certification' });
  }
});

/**
 * DELETE /students/:id/certifications/:certificationId
 */
router.delete('/:id/certifications/:certificationId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const certificationId = String(req.params.certificationId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('certifications')
      .delete()
      .eq('id', certificationId)
      .eq('student_id', id)
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      res.status(404).json({ error: 'Certification not found' });
      return;
    }
    res.json({ message: 'Certification deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete certification' });
  }
});

// ============================================================================
// Experiences Sub-Resource
// ============================================================================

/**
 * GET /students/:id/experiences
 */
router.get('/:id/experiences', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canAccessStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('experiences')
      .select('*')
      .eq('student_id', id)
      .order('start_date', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch experiences' });
  }
});

/**
 * POST /students/:id/experiences
 */
router.post('/:id/experiences', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const organization = (req.body.organization || '').trim();
  const role = (req.body.role || '').trim();
  const startDate = req.body.startDate || req.body.start_date;
  const endDate = req.body.endDate ?? req.body.end_date ?? null;
  const description = (req.body.description || '').trim();

  if (!organization || !role || !startDate || !description) {
    res.status(400).json({ error: 'organization, role, startDate, and description are required' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('experiences')
      .insert({
        student_id: id,
        organization,
        role,
        start_date: startDate,
        end_date: endDate || null,
        description
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to add experience' });
  }
});

/**
 * PATCH /students/:id/experiences/:experienceId
 */
router.patch('/:id/experiences/:experienceId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const experienceId = String(req.params.experienceId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const updatePayload: Record<string, any> = {};
  if (req.body.organization !== undefined) updatePayload.organization = String(req.body.organization).trim();
  if (req.body.role !== undefined) updatePayload.role = String(req.body.role).trim();
  if (req.body.startDate !== undefined || req.body.start_date !== undefined) {
    updatePayload.start_date = req.body.startDate ?? req.body.start_date;
  }
  if (req.body.endDate !== undefined || req.body.end_date !== undefined) {
    updatePayload.end_date = req.body.endDate ?? req.body.end_date ?? null;
  }
  if (req.body.description !== undefined) updatePayload.description = String(req.body.description).trim();

  if (Object.keys(updatePayload).length === 0) {
    res.status(400).json({ error: 'No valid experience fields provided' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('experiences')
      .update(updatePayload)
      .eq('id', experienceId)
      .eq('student_id', id)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: 'Experience not found' });
      return;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update experience' });
  }
});

/**
 * DELETE /students/:id/experiences/:experienceId
 */
router.delete('/:id/experiences/:experienceId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  const experienceId = String(req.params.experienceId);
  if (!canModifyStudent(req, id)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const userClient = req.supabase || getSupabaseAdminClient();
    const { data, error } = await userClient
      .from('experiences')
      .delete()
      .eq('id', experienceId)
      .eq('student_id', id)
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      res.status(404).json({ error: 'Experience not found' });
      return;
    }
    res.json({ message: 'Experience deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete experience' });
  }
});

export default router;
