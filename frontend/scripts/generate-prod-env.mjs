#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const targetPath = path.resolve(__dirname, '../src/environments/environment.prod.ts');

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

const missing = [];
if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('YOUR_SUPABASE_URL')) {
  missing.push('SUPABASE_URL');
}
if (!supabaseAnonKey || supabaseAnonKey.includes('placeholder') || supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')) {
  missing.push('SUPABASE_ANON_KEY');
}

if (missing.length > 0) {
  console.error(
    `[generate-prod-env] ERROR: Missing or invalid required production environment variable(s): ${missing.join(', ')}.\n` +
    `Please configure SUPABASE_URL and SUPABASE_ANON_KEY in your Vercel Project Settings -> Environment Variables before building.`
  );
  process.exit(1);
}

function isServiceRoleKey(key) {
  if (key.startsWith('sb_secret') || key.includes('service_role')) {
    return true;
  }
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      if (payload && payload.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JSON or malformed segment; fall through to standard key handling
    }
  }
  return false;
}

if (isServiceRoleKey(supabaseAnonKey)) {
  console.error(
    '[generate-prod-env] SECURITY ERROR: Refusing to embed a secret/service_role key into frontend environment.prod.ts. Use only the public SUPABASE_ANON_KEY.'
  );
  process.exit(1);
}

const content = `// AUTO-GENERATED AT BUILD TIME BY scripts/generate-prod-env.mjs — DO NOT COMMIT
export const environment = {
  production: true,
  apiUrl: 'https://api.campusconnect.vedaangsharma.in/api/v1',
  frontendUrl: 'https://campusconnect.vedaangsharma.in',
  supabase: {
    url: ${JSON.stringify(supabaseUrl)},
    anonKey: ${JSON.stringify(supabaseAnonKey)},
  },
  appName: 'CampusConnect',
  institutionName: 'Vivekananda Global University'
};
`;

fs.mkdirSync(path.dirname(targetPath), { recursive: true });
fs.writeFileSync(targetPath, content, 'utf8');
console.log('[generate-prod-env] Generated src/environments/environment.prod.ts for production build.');
