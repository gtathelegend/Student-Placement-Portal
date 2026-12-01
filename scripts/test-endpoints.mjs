import fetch from 'node:http';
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

async function testEndpoints() {
  const endpoints = [
    '/rest/v1/',
    '/auth/v1/health',
    '/storage/v1/bucket',
    '/pg/query',
    '/database/query'
  ];

  for (const ep of endpoints) {
    try {
      const res = await globalThis.fetch(`${env.SUPABASE_URL}${ep}`, {
        headers: {
          'apikey': env.SUPABASE_SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      });
      console.log(`Endpoint: ${ep} => status: ${res.status}`);
      if (res.status === 200) {
        const text = await res.text();
        console.log(`Response: ${text.slice(0, 100)}`);
      }
    } catch (e) {
      console.log(`Endpoint: ${ep} => fetch error: ${e.message}`);
    }
  }
}

testEndpoints();
