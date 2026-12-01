// ==============================================================================
// CampusConnect — Angular Base / Fallback Environment
// ==============================================================================
// Default environment configuration.
// In development, fileReplacements switches this with environment.development.ts.
// In production builds, fileReplacements switches this with environment.prod.ts.
// ==============================================================================

export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api/v1',
  frontendUrl: 'http://localhost:4200',
  supabase: {
    url: '',
    anonKey: '',
  },
  appName: 'CampusConnect',
  institutionName: 'Vivekananda Global University'
};
