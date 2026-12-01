import { readFileSync, writeFileSync } from 'node:fs';

const files = [
  'supabase/migrations/20261129000001_initial_schema.sql',
  'supabase/migrations/20261129000002_auth_triggers_and_functions.sql',
  'supabase/migrations/20261129000003_business_rules_and_history.sql',
  'supabase/migrations/20261129000004_row_level_security.sql',
  'supabase/seed.sql'
];

let masterSql = `-- ==============================================================================
-- CampusConnect — Clean Master Database Migration & Seed Data
-- ==============================================================================
-- Generated on: ${new Date().toISOString()}
-- Target: Supabase PostgreSQL (PostgreSQL 15+)
-- Storage buckets are created and managed via the Supabase Storage API.
-- ==============================================================================

`;

for (const file of files) {
  const content = readFileSync(file, 'utf-8');
  masterSql += `\n-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n`;
  masterSql += `-- SOURCE: ${file}\n`;
  masterSql += `-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n\n`;
  masterSql += content + '\n';
}

masterSql += `\n-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n`;
masterSql += `-- PERMISSIONS & POSTGREST SCHEMA CACHE RELOAD\n`;
masterSql += `-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>\n\n`;
masterSql += `GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;\n`;
masterSql += `GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;\n`;
masterSql += `GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;\n`;
masterSql += `GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;\n\n`;
masterSql += `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;\n`;
masterSql += `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;\n`;
masterSql += `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;\n\n`;
masterSql += `NOTIFY pgrst, 'reload schema';\n`;

writeFileSync('supabase/consolidated_master_migration.sql', masterSql, 'utf-8');
console.log('Successfully updated supabase/consolidated_master_migration.sql without storage conflict. Length:', masterSql.length);
