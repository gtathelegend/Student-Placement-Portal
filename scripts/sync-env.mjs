#!/usr/bin/env node
/**
 * CampusConnect — Environment Synchronization Script
 * 
 * Safely extracts SUPABASE_URL and SUPABASE_ANON_KEY from the root .env file
 * and generates frontend/src/environments/environment.development.ts for Angular CLI.
 * 
 * SECURITY ENFORCEMENT:
 * - NEVER extracts SUPABASE_SERVICE_ROLE_KEY or any secret credentials.
 * - Leaves placeholders if .env is missing or variables are empty.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

const envFilePath = join(rootDir, '.env');
const targetEnvDevPath = join(rootDir, 'frontend', 'src', 'environments', 'environment.development.ts');

function parseDotEnv(content) {
  const env = {};
  const lines = content.split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const equalsIdx = line.indexOf('=');
    if (equalsIdx !== -1) {
      const key = line.slice(0, equalsIdx).trim();
      let val = line.slice(equalsIdx + 1).trim();
      // Remove surrounding quotes if present
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

let supabaseUrl = '';
let supabaseAnonKey = '';

if (existsSync(envFilePath)) {
  try {
    const envContent = readFileSync(envFilePath, 'utf-8');
    const parsed = parseDotEnv(envContent);
    supabaseUrl = parsed.SUPABASE_URL || '';
    supabaseAnonKey = parsed.SUPABASE_ANON_KEY || '';
  } catch (err) {
    console.warn(`[sync-env] Warning: Could not read .env: ${err.message}`);
  }
} else {
  console.log('[sync-env] Note: .env not found. Using empty placeholders in environment.development.ts.');
}

const envTemplate = `// ==============================================================================
// CampusConnect — Angular Development Environment Configuration
// ==============================================================================
// Generated automatically by scripts/sync-env.mjs from root .env
// You can also edit this file directly to set local credentials.
//
// SECURITY WARNING:
// - This file is ignored by Git and will NEVER be committed.
// - NEVER expose SUPABASE_SERVICE_ROLE_KEY here. Only public keys belong in browser code.
// ==============================================================================

export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api/v1',
  supabase: {
    url: '${supabaseUrl.replace(/'/g, "\\'")}',
    anonKey: '${supabaseAnonKey.replace(/'/g, "\\'")}',
  },
  appName: 'CampusConnect',
  institutionName: 'Vivekananda Global University'
};
`;

try {
  writeFileSync(targetEnvDevPath, envTemplate, 'utf-8');
  console.log('[sync-env] Successfully updated frontend/src/environments/environment.development.ts');
  if (supabaseUrl && supabaseAnonKey) {
    console.log('[sync-env] Configured Supabase URL and Anon/Publishable Key for local Angular development.');
  } else {
    console.log('[sync-env] Notice: Supabase URL or Anon Key is empty in .env. Enter your credentials in .env or environment.development.ts.');
  }
} catch (err) {
  console.error(`[sync-env] Error writing environment file: ${err.message}`);
  process.exit(1);
}
