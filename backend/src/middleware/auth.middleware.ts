import { Request, Response, NextFunction } from 'express';
import { verifyUserToken, createUserSupabaseClient, getSupabaseAdminClient } from '../config/supabase';
import { User } from '@supabase/supabase-js';

export interface AuthenticatedRequest extends Request {
  user?: User & { role?: string; profile?: any };
  supabase?: ReturnType<typeof createUserSupabaseClient>;
  userToken?: string;
}

/**
 * Middleware: Verifies Bearer JWT with Supabase Auth.
 * Injects authenticated user and user-scoped Supabase client into req.
 */
export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token required (Bearer format)' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const user = await verifyUserToken(token);
    req.userToken = token;
    const authenticatedUser: NonNullable<AuthenticatedRequest['user']> = { ...user, role: 'student' };
    req.supabase = createUserSupabaseClient(token);

    // Fetch user role from profiles table using admin client to prevent tampering
    try {
      const adminClient = getSupabaseAdminClient();
      const { data: profile } = await adminClient
        .from('profiles')
        .select('role, name, email, department')
        .eq('id', user.id)
        .single();

      if (profile) {
        authenticatedUser.role = profile.role || 'student';
        authenticatedUser.profile = profile;
      }
    } catch {
      authenticatedUser.role = 'student';
    }

    req.user = authenticatedUser;
    next();
  } catch (err: any) {
    res.status(401).json({ error: 'Invalid, expired, or malformed authentication token', details: err.message });
  }
}

/**
 * Middleware: Enforces role-based access control.
 */
export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated request' });
      return;
    }

    const userRole = req.user.role || 'student';
    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        error: 'Forbidden: Insufficient privileges',
        requiredRoles: allowedRoles,
        userRole
      });
      return;
    }

    next();
  };
}
