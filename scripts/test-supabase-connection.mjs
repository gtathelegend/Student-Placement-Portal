import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const envContent = readFileSync('.env', 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const idx = trimmed.indexOf('=');
  if (idx !== -1) {
    let v = trimmed.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[trimmed.slice(0, idx).trim()] = v;
  }
}

const supabaseUrl = env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = env.SUPABASE_ANON_KEY;

const client = createClient(supabaseUrl, serviceKey);

async function testConnection() {
  console.log('Testing Supabase Service Role client connection...');
  try {
    // Check if we can query pg_tables or information_schema via RPC or direct REST
    // In PostgREST, we can try to query standard public tables or inspect what returns 404 vs 200
    const targetTables = [
      'profiles', 'skills', 'student_skills', 'student_projects',
      'certifications', 'experiences', 'companies', 'placement_drives',
      'bookmarks', 'applications', 'application_status_history', 'interviews',
      'notifications', 'announcements', 'audit_logs', 'portal_settings'
    ];

    const results = {};
    for (const table of targetTables) {
      const { data, error, status } = await client.from(table).select('count', { count: 'exact', head: true });
      if (error) {
        results[table] = { exists: false, code: error.code, message: error.message };
      } else {
        results[table] = { exists: true, status };
      }
    }

    console.log('Table existence check:', JSON.stringify(results, null, 2));
  } catch (err) {
    console.error('Connection error:', err.message);
  }
}

testConnection();
