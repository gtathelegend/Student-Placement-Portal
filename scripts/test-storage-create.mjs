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

async function testStorage() {
  console.log('Testing createBucket via service role key...');
  const { data, error } = await client.storage.createBucket('resumes', {
    public: false,
    fileSizeLimit: 5242880,
    allowedMimeTypes: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  });
  console.log('Result for resumes bucket:', { data, error });

  const { data: b2, error: e2 } = await client.storage.createBucket('company-logos', {
    public: true,
    fileSizeLimit: 2097152,
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
  });
  console.log('Result for company-logos bucket:', { data: b2, error: e2 });

  const { data: b3, error: e3 } = await client.storage.createBucket('avatars', {
    public: true,
    fileSizeLimit: 2097152,
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp']
  });
  console.log('Result for avatars bucket:', { data: b3, error: e3 });

  const { data: buckets } = await client.storage.listBuckets();
  console.log('All buckets now:', buckets?.map(b => b.name));
}

testStorage();
