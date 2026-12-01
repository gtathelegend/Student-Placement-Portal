import { Router, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

function getPublicSupabaseClient() {
  const url = process.env.SUPABASE_URL || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';
  return createClient(url, anonKey, {
    auth: { persistSession: false }
  });
}

/**
 * POST /auth/login
 */
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  try {
    const publicClient = getPublicSupabaseClient();

    const { data, error } = await publicClient.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.session) {
      res.status(401).json({ error: error?.message || 'Invalid credentials' });
      return;
    }

    // Fetch user profile
    const admin = getSupabaseAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    res.json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: {
        id: data.user.id,
        email: data.user.email,
        role: profile?.role || 'student',
        name: profile?.name || data.user.user_metadata?.name || '',
        fullName: profile?.name || data.user.user_metadata?.name || '',
        department: profile?.department || '',
        profileCompletion: profile?.profile_completion ?? 50,
        profileCompleted: (profile?.profile_completion ?? 0) >= 80,
        avatarUrl: profile?.avatar_url || ''
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

/**
 * POST /auth/register
 * Enforces role safety: Only 'student' role can be registered publicly.
 */
router.post('/register', async (req: Request, res: Response) => {
  const { email, password, fullName, name, studentId, rollNumber, department, graduationYear, phone } = req.body;
  const resolvedName = (name || fullName || '').trim();
  const resolvedStudentId = (studentId || rollNumber || '').trim();

  if (!email || !password || !resolvedName) {
    res.status(400).json({ error: 'Email, password, and name are required' });
    return;
  }

  try {
    const publicClient = getPublicSupabaseClient();

    // Public registration explicitly locks role to 'student'
    const { data, error } = await publicClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: resolvedName,
          studentId: resolvedStudentId || null,
          role: 'student',
          department: department || '',
          graduation_year: graduationYear || null,
          phone: phone || ''
        }
      }
    });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: data.user?.id,
        email: data.user?.email,
        name: resolvedName,
        role: 'student'
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /auth/logout
 */
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.userToken) {
      const publicClient = getPublicSupabaseClient();
      await publicClient.auth.signOut();
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Logout failed', details: err.message });
  }
});

/**
 * GET /auth/me
 */
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data: profile } = await admin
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
      .eq('id', req.user!.id)
      .single();

    res.json({
      user: {
        id: req.user!.id,
        email: req.user!.email,
        role: profile?.role || 'student',
        name: profile?.name || '',
        fullName: profile?.name || '',
        department: profile?.department || '',
        profileCompletion: profile?.profile_completion ?? 50,
        profileCompleted: (profile?.profile_completion ?? 0) >= 80,
        profile
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve user profile' });
  }
});

export default router;
