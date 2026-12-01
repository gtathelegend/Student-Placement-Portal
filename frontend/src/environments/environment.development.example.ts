// ==============================================================================
// CampusConnect — Angular Development Environment (Template Example)
// ==============================================================================
// Copy this file to environment.development.ts:
// cp src/environments/environment.development.example.ts src/environments/environment.development.ts
//
// Or run: npm run env:sync (from project root to copy from .env)
//
// SECURITY: NEVER place SUPABASE_SERVICE_ROLE_KEY in frontend code!
// ==============================================================================

export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api/v1',
  frontendUrl: 'http://localhost:4200',
  supabase: {
    url: '', // e.g. https://xyzcompany.supabase.co
    anonKey: '', // e.g. eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... or sbp_...
  },
  appName: 'CampusConnect',
  institutionName: 'Vivekananda Global University'
};
