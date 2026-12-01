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

async function testRpc() {
  console.log('Testing RPC is_admin_or_officer...');
  const res1 = await client.rpc('is_admin_or_officer');
  console.log('RPC result:', res1);

  console.log('\nTesting query on pg_tables or information_schema...');
  const res2 = await client.from('pg_tables').select('*').limit(5);
  console.log('pg_tables result:', res2);
}

testRpc();
