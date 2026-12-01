/**
 * CampusConnect Backend — Reliable Environment Variable Preloader
 *
 * Guarantees environment variables are loaded from the nearest .env file
 * before any other module attempts to read process.env.
 *
 * Works reliably regardless of the current working directory from which
 * the process was started.
 */
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';

// In NodeNext/CommonJS output, __dirname is natively provided by Node
const configDir = typeof __dirname !== 'undefined'
  ? __dirname
  : process.cwd();

// Candidate paths in priority order:
// 1. backend/.env (../../.env from backend/src/config)
// 2. root .env (../../../.env from backend/src/config)
// 3. process.cwd() / backend/.env
// 4. process.cwd() / .env
const candidates = [
  path.resolve(configDir, '../../.env'),
  path.resolve(configDir, '../../../.env'),
  path.resolve(process.cwd(), 'backend/.env'),
  path.resolve(process.cwd(), '.env')
];

let loadedPath: string | null = null;

for (const envPath of candidates) {
  if (fs.existsSync(envPath)) {
    const result = dotenv.config({ path: envPath });
    if (!result.error && process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
      loadedPath = envPath;
      break;
    }
  }
}

export const envLoadedFrom = loadedPath;
