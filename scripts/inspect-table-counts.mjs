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

const client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function inspectSampleData() {
  const sampleTables = ['portal_settings', 'companies', 'skills', 'announcements', 'profiles'];
  for (const table of sampleTables) {
    const { data, error } = await client.from(table).select('*').limit(3);
    if (error) {
      console.log(`[${table}] Error:`, error.message);
    } else {
      console.log(`[${table}] Row count fetched: ${data.length}`, data);
    }
  }
}

inspectSampleData();
