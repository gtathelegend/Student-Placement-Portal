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

async function inspectOpenApi() {
  const url = `${env.SUPABASE_URL}/rest/v1/`;
  console.log('Fetching PostgREST OpenAPI spec from:', url);
  for (const [keyName, keyValue] of [['ANON', env.SUPABASE_ANON_KEY], ['SERVICE', env.SUPABASE_SERVICE_ROLE_KEY]]) {
    try {
      const res = await globalThis.fetch(url, {
        headers: {
          'apikey': keyValue,
          'Authorization': `Bearer ${keyValue}`
        }
      });

      console.log(`[${keyName}] status:`, res.status);
      const text = await res.text();
      try {
        const body = JSON.parse(text);
        console.log(`[${keyName}] Definitions/Tables:`, Object.keys(body.definitions || {}));
        console.log(`[${keyName}] Paths:`, Object.keys(body.paths || {}));
        if (body.message || body.error) console.log(`[${keyName}] Message:`, body.message || body.error);
      } catch {
        console.log(`[${keyName}] Body:`, text.slice(0, 200));
      }
    } catch (err) {
      console.error(`[${keyName}] Fetch error:`, err.message);
    }
  }
}

inspectOpenApi();
