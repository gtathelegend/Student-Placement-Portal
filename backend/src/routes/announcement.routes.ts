import { Router, Response } from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

const VALID_TARGET_AUDIENCES = ['All', 'Students', 'Specific Department'] as const;

/**
 * GET /announcements
 */
router.get('/announcements', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { category, priority } = req.query;

  try {
    const admin = getSupabaseAdminClient();
    let query = admin
      .from('announcements')
      .select('*, profiles:created_by (name)')
      .order('published_at', { ascending: false });

    if (category && category !== 'All') {
      query = query.eq('category', category as string);
    }
    if (priority && priority !== 'All') {
      query = query.eq('priority', priority as string);
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

/**
 * POST /announcements
 */
router.post('/announcements', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { title, content, category, priority, targetAudience, target_audience, department, author } = req.body;
  const createdBy = req.user!.id;

  if (!title || !content) {
    res.status(400).json({ error: 'Title and content are required' });
    return;
  }

  let resolvedAudience = targetAudience || target_audience || 'All';
  if (resolvedAudience === 'All Students') resolvedAudience = 'Students';
  if (!VALID_TARGET_AUDIENCES.includes(resolvedAudience)) {
    res.status(400).json({ error: `Invalid targetAudience. Must be one of: ${VALID_TARGET_AUDIENCES.join(', ')}` });
    return;
  }

  const resolvedAuthor = (author || req.user?.profile?.name || 'Placement Office').trim();

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('announcements')
      .insert({
        title: title.trim(),
        content: content.trim(),
        category: category || 'General',
        priority: priority || 'Medium',
        target_audience: resolvedAudience,
        department: resolvedAudience === 'Specific Department' ? (department || null) : null,
        author: resolvedAuthor,
        created_by: createdBy
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

/**
 * PUT /announcements/:id
 */
router.put('/announcements/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { title, content, category, priority, targetAudience, target_audience, department } = req.body;

  const updatePayload: Record<string, any> = {};
  if (title !== undefined) updatePayload.title = title;
  if (content !== undefined) updatePayload.content = content;
  if (category !== undefined) updatePayload.category = category;
  if (priority !== undefined) updatePayload.priority = priority;
  if (targetAudience !== undefined || target_audience !== undefined) {
    let resolvedAudience = targetAudience ?? target_audience;
    if (resolvedAudience === 'All Students') resolvedAudience = 'Students';
    if (!VALID_TARGET_AUDIENCES.includes(resolvedAudience)) {
      res.status(400).json({ error: `Invalid targetAudience. Must be one of: ${VALID_TARGET_AUDIENCES.join(', ')}` });
      return;
    }
    updatePayload.target_audience = resolvedAudience;
  }
  if (department !== undefined) updatePayload.department = department;

  if (Object.keys(updatePayload).length === 0) {
    res.status(400).json({ error: 'No valid announcement fields provided for update' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('announcements')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        res.status(404).json({ error: 'Announcement not found' });
        return;
      }
      throw error;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update announcement' });
  }
});

/**
 * DELETE /announcements/:id
 */
router.delete('/announcements/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const { error } = await admin.from('announcements').delete().eq('id', id);
    if (error) throw error;
    res.json({ message: 'Announcement deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
});

/**
 * GET /notifications
 * Student's notifications.
 */
router.get('/notifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.user!.id;
  const { unreadOnly } = req.query;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    let query = db
      .from('notifications')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (unreadOnly === 'true') {
      query = query.eq('is_read', false);
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json(data || []);
  } catch {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * PATCH /notifications/:id/read
 */
router.patch('/notifications/:id/read', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const studentId = req.user!.id;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data, error } = await db
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('student_id', studentId)
      .select()
      .single();

    if (error || !data) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

/**
 * PATCH /notifications/read-all
 */
router.patch('/notifications/read-all', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const studentId = req.user!.id;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { error } = await db
      .from('notifications')
      .update({ is_read: true })
      .eq('student_id', studentId)
      .eq('is_read', false);

    if (error) throw error;
    res.json({ message: 'All notifications marked as read' });
  } catch {
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
});

export default router;
