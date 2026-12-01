import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve('.env');
if (!existsSync(envPath)) {
  console.log(JSON.stringify({ status: 'ERROR', error: 'Missing .env file' }));
  process.exit(1);
}

const content = readFileSync(envPath, 'utf-8');
const lines = content.split('\n');
const env = {};
for (const line of lines) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const idx = trimmed.indexOf('=');
  if (idx !== -1) {
    const k = trimmed.slice(0, idx).trim();
    let v = trimmed.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[k] = v;
  }
}

const url = env.SUPABASE_URL || '';
const anon = env.SUPABASE_ANON_KEY || '';
const service = env.SUPABASE_SERVICE_ROLE_KEY || '';

const urlValid = !!url && url.startsWith('http') && !url.includes('placeholder') && !url.includes('your-project');
const anonValid = !!anon && anon.length > 20 && !anon.includes('placeholder') && !anon.includes('your-anon');
const serviceValid = !!service && service.length > 20 && !service.includes('placeholder') && !service.includes('your-service');

// Mask URL project ref partially
let maskedUrl = 'MISSING';
let projectRef = '';
if (urlValid) {
  try {
    const parsed = new URL(url);
    maskedUrl = parsed.origin;
    projectRef = parsed.hostname.split('.')[0];
  } catch (e) {
    maskedUrl = 'INVALID_URL_FORMAT';
  }
}

console.log(JSON.stringify({
  status: urlValid && anonValid && serviceValid ? 'SUCCESS' : 'INCOMPLETE',
  urlValid,
  anonValid,
  serviceValid,
  projectRef,
  maskedUrl,
  anonPrefix: anonValid ? `${anon.slice(0, 6)}... (len: ${anon.length})` : 'MISSING_OR_PLACEHOLDER',
  servicePrefix: serviceValid ? `${service.slice(0, 6)}... (len: ${service.length})` : 'MISSING_OR_PLACEHOLDER'
}, null, 2));
