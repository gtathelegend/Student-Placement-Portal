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

const client = createClient(supabaseUrl, serviceKey);

async function verifyAll() {
  console.log('=== VERIFYING REMOTE SUPABASE DATABASE ===');
  console.log(`Connecting to: ${supabaseUrl}`);

  const targetTables = [
    'profiles', 'skills', 'student_skills', 'student_projects',
    'certifications', 'experiences', 'companies', 'placement_drives',
    'bookmarks', 'applications', 'application_status_history', 'interviews',
    'notifications', 'announcements', 'audit_logs', 'portal_settings'
  ];

  const tableReport = {};
  for (const table of targetTables) {
    try {
      const { data, count, error } = await client
        .from(table)
        .select('*', { count: 'exact' })
        .limit(1);

      if (error) {
        tableReport[table] = { exists: false, error: error.message };
      } else {
        const sampleKeys = data && data.length > 0 ? Object.keys(data[0]) : [];
        tableReport[table] = {
          exists: true,
          rowCount: count,
          sampleColumns: sampleKeys
        };
      }
    } catch (err) {
      tableReport[table] = { exists: false, error: err.message };
    }
  }

  console.log('\n--- 16 TABLES VERIFICATION REPORT ---');
  console.log(JSON.stringify(tableReport, null, 2));

  // Verify storage buckets
  console.log('\n--- STORAGE BUCKETS VERIFICATION ---');
  try {
    const { data: buckets, error: bErr } = await client.storage.listBuckets();
    if (bErr) {
      console.error('Bucket list error:', bErr.message);
    } else {
      console.log('Buckets found:', buckets.map(b => ({ id: b.id, name: b.name, public: b.public })));
    }
  } catch (err) {
    console.error('Bucket inspection exception:', err.message);
  }

  // Verify seed data details
  console.log('\n--- SEED DATA DETAILS ---');
  const { data: companies } = await client.from('companies').select('name, industry').limit(10);
  console.log('Companies:', companies?.map(c => `${c.name} (${c.industry})`));

  const { data: drives } = await client.from('placement_drives').select('title, package_lpa, min_cgpa').limit(10);
  console.log('Placement Drives:', drives?.map(d => `${d.title} - ${d.package_lpa} LPA`));

  const { data: settings } = await client.from('portal_settings').select('university_name, academic_year').limit(1);
  console.log('Portal Settings:', settings);
}

verifyAll();
