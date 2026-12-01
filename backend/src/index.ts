import './config/env';
import { app } from './app';
import { verifyBackendSupabaseConfig } from './config/supabase';

const PORT = process.env.PORT || 5000;

// Verify Supabase environment configuration on startup
const configStatus = verifyBackendSupabaseConfig();
if (!configStatus.isConfigured) {
  console.warn(
    `[Backend Startup Warning] Supabase credentials incomplete. Missing: ${configStatus.missingFields.join(', ')}. ` +
    `Ensure .env is configured with SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.`
  );
} else {
  console.log('[Backend] Supabase connection parameters verified.');
}

app.listen(PORT, () => {
  console.log(`[CampusConnect Backend] Listening on http://localhost:${PORT}`);
  console.log(`[CampusConnect Backend] API Base: http://localhost:${PORT}/api/v1`);
});
