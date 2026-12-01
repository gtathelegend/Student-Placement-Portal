/**
 * CampusConnect Backend — Centralized Supabase Client Module
 *
 * ARCHITECTURAL DESIGN:
 * 1. User-Scoped Client (`createUserSupabaseClient(jwtToken)`):
 *    - Authenticates queries with the user's bearer token.
 *    - Enforces Row-Level Security (RLS) policies at the database layer.
 *    - Used for all standard student and staff API endpoints.
 *
 * 2. Admin Privileged Client (`supabaseAdmin`):
 *    - Initialized with SUPABASE_SERVICE_ROLE_KEY.
 *    - Bypasses RLS to perform system-level tasks (e.g. system audit logs, automated cron jobs).
 *    - SECURITY WARNING: Never use this client directly on unauthenticated requests.
 *      The backend must still verify user JWTs and authorize roles.
 */

import './env';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Access configuration dynamically from process.env to prevent stale module-load bindings
export function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || '').trim();
}

export function getSupabaseAnonKey(): string {
  return (process.env.SUPABASE_ANON_KEY || '').trim();
}

export function getSupabaseServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

export interface BackendSupabaseConfigStatus {
  isConfigured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  missingFields: string[];
}

/**
 * Validates backend Supabase environment variables without logging sensitive credentials.
 */
export function verifyBackendSupabaseConfig(): BackendSupabaseConfigStatus {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  const hasUrl = !!url && !url.includes('placeholder') && !url.includes('YOUR_');
  const hasAnonKey = !!anonKey && !anonKey.includes('placeholder') && !anonKey.includes('YOUR_');
  const hasServiceRoleKey = !!serviceRoleKey && !serviceRoleKey.includes('placeholder') && !serviceRoleKey.includes('YOUR_');

  const missingFields: string[] = [];
  if (!hasUrl) missingFields.push('SUPABASE_URL');
  if (!hasAnonKey) missingFields.push('SUPABASE_ANON_KEY');
  if (!hasServiceRoleKey) missingFields.push('SUPABASE_SERVICE_ROLE_KEY');

  return {
    isConfigured: hasUrl && (hasAnonKey || hasServiceRoleKey),
    hasUrl,
    hasAnonKey,
    hasServiceRoleKey,
    missingFields
  };
}

/**
 * Creates a user-scoped Supabase client that forwards the caller's JWT.
 * Guarantees that Row Level Security (RLS) policies evaluate against `auth.uid()`.
 */
export function createUserSupabaseClient(userJwt: string): SupabaseClient {
  if (process.env.NODE_ENV === 'test' && testUserClientOverride) {
    return testUserClientOverride(userJwt);
  }
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  if (!url || !anonKey) {
    throw new Error('[Backend Supabase] Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment.');
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: {
      headers: {
        Authorization: `Bearer ${userJwt}`
      }
    }
  });
}

/**
 * Administrative Supabase client using the Service Role Key.
 *
 * CRITICAL SECURITY INVARIANT:
 * - Bypasses Row Level Security (RLS).
 * - Must ONLY be called by verified admin controllers or internal background routines.
 * - Calling endpoints must verify caller permissions before using this client.
 */
let cachedAdminClient: SupabaseClient | null = null;
let testAdminClientOverride: any = null;
let testVerifyTokenOverride: ((token: string) => Promise<any>) | null = null;
let testUserClientOverride: ((jwt: string) => any) | null = null;

/**
 * Test-only hook (strictly ignored outside NODE_ENV === 'test').
 */
export function __setSupabaseTestOverrides(overrides: {
  adminClient?: any;
  verifyUserToken?: (token: string) => Promise<any>;
  createUserSupabaseClient?: (jwt: string) => any;
} | null): void {
  if (process.env.NODE_ENV !== 'test') return;
  testAdminClientOverride = overrides?.adminClient ?? null;
  testVerifyTokenOverride = overrides?.verifyUserToken ?? null;
  testUserClientOverride = overrides?.createUserSupabaseClient ?? null;
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (process.env.NODE_ENV === 'test' && testAdminClientOverride) {
    return testAdminClientOverride;
  }
  if (cachedAdminClient) return cachedAdminClient;

  const url = getSupabaseUrl();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  if (!url || !serviceRoleKey) {
    throw new Error(
      '[Backend Supabase] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment. ' +
      'Please check your .env configuration.'
    );
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  return cachedAdminClient;
}

/**
 * Helper to verify an incoming JWT and extract the authenticated Supabase user.
 */
export async function verifyUserToken(token: string) {
  if (process.env.NODE_ENV === 'test' && testVerifyTokenOverride) {
    return testVerifyTokenOverride(token);
  }
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  if (!url || !anonKey) {
    throw new Error('[Backend Supabase] Missing Supabase configuration for token verification.');
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false }
  });

  const { data: { user }, error } = await client.auth.getUser(token);
  if (error || !user) {
    throw new Error(`[Backend Supabase] Invalid or expired authentication token: ${error?.message}`);
  }

  return user;
}
