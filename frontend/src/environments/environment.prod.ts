// ==============================================================================
// CampusConnect — Angular Production Environment
// ==============================================================================
// In production, Supabase public URL and publishable/anon key are injected
// at CI/CD build time or via environment configuration.
//
// SECURITY: NEVER place SUPABASE_SERVICE_ROLE_KEY here.
// ==============================================================================

export const environment = {
  production: true,
  apiUrl: 'https://api.campusconnect.vedaangsharma.in/api/v1',
  supabase: {
    url: '',
    anonKey: '',
  },
  appName: 'CampusConnect',
  institutionName: 'Vivekananda Global University'
};
