# CampusConnect: Database Migration Execution Checklist

This checklist provides a reliable, step-by-step procedure for executing the CampusConnect Supabase PostgreSQL migrations and verifying data integrity.

---

## 1. Pre-Execution Verification

Before running migrations, confirm the following prerequisites:

- [ ] Repository working tree is clean.
- [ ] Migration files exist in `supabase/migrations/`:
  - `20261129000001_initial_schema.sql`
  - `20261129000002_auth_triggers_and_functions.sql`
  - `20261129000003_business_rules_and_history.sql`
  - `20261129000004_row_level_security.sql`
  - `20261129000005_storage_buckets_and_policies.sql`
- [ ] Development seed data exists in `supabase/seed.sql`.
- [ ] Project configuration exists in `supabase/config.toml`.

---

## 2. Execution Path A: Local Development (Docker & Supabase CLI)

Use this path when running the database locally via Docker.

### Step 1: Start Docker Desktop
Ensure Docker Desktop is started and the Docker daemon is responding:
```bash
docker ps
```

### Step 2: Start Local Supabase Stack
```bash
npx supabase start
```
*Expected Output*: Local PostgreSQL, Auth, and Storage containers start on ports `54321` (API) and `54322` (DB). Studio is available at `http://localhost:54323`.

### Step 3: Apply Migrations & Seed Data
```bash
npx supabase db reset
```
*Expected Output*:
```
Applying migration 20261129000001_initial_schema.sql...
Applying migration 20261129000002_auth_triggers_and_functions.sql...
Applying migration 20261129000003_business_rules_and_history.sql...
Applying migration 20261129000004_row_level_security.sql...
Applying migration 20261129000005_storage_buckets_and_policies.sql...
Seeding data from supabase/seed.sql...
Reset complete.
```

### Step 4: Verify Migration Status
```bash
npx supabase migration list
```

---

## 3. Execution Path B: Remote Supabase Cloud Project

Use this path when deploying to a remote Supabase Cloud project.

### Step 1: Authenticate with Supabase
```bash
npx supabase login
```

### Step 2: Link Remote Project
```bash
npx supabase link --project-ref <your-supabase-project-id>
```

### Step 3: Push Migrations
```bash
npx supabase db push
```

### Step 4: Apply Development Seed (Optional for Staging)
```bash
psql -h db.<your-supabase-project-id>.supabase.co -U postgres -d postgres -f supabase/seed.sql
```

---

## 4. Post-Migration Verification Queries

Execute the following queries in the Supabase SQL Editor or psql to verify the deployment:

### Query 1: Verify All 16 Tables Exist
```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```
*Expected result*: Exactly 16 tables (`announcements`, `application_status_history`, `applications`, `audit_logs`, `bookmarks`, `certifications`, `companies`, `experiences`, `interviews`, `notifications`, `placement_drives`, `portal_settings`, `profiles`, `skills`, `student_projects`, `student_skills`).

### Query 2: Verify RLS is Enabled on All 16 Tables
```sql
SELECT relname AS table_name, relrowsecurity AS rls_enabled
FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
ORDER BY table_name;
```
*Expected result*: `rls_enabled` is `true` for all 16 tables.

### Query 3: Verify Storage Buckets
```sql
SELECT id, name, public, file_size_limit
FROM storage.buckets;
```
*Expected result*: 3 buckets (`resumes`, `company-logos`, `avatars`).

### Query 4: Verify Seed Data
```sql
SELECT 'companies' AS entity, COUNT(*) FROM public.companies
UNION ALL
SELECT 'placement_drives', COUNT(*) FROM public.placement_drives
UNION ALL
SELECT 'skills', COUNT(*) FROM public.skills
UNION ALL
SELECT 'announcements', COUNT(*) FROM public.announcements;
```
*Expected result*:
- `companies`: 6
- `placement_drives`: 4
- `skills`: 35
- `announcements`: 3

---

## 5. Troubleshooting Common Issues

| Issue / Error | Cause | Resolution |
|---|---|---|
| `dial error connect ECONNREFUSED 127.0.0.1:54322` | Docker daemon is not running on host machine. | Start Docker Desktop, wait for engine to initialize, and retry `npx supabase start`. |
| `violates foreign key constraint fk_interview_application_student` | Attempting to insert an interview where the `student_id` does not match the application. | Ensure the interview payload uses the exact `student_id` present on the referenced `application_id`. |
| `permission denied for function is_admin` | Unauthenticated client attempting to invoke security definer function. | Ensure client provides valid JWT or runs within authenticated context. |
| `Eligibility failure: Your current CGPA is below the minimum required` | Business rule trigger preventing unqualified student from applying to drive. | Expected behavior. Ensure test student record has `cgpa >= drive.min_cgpa`. |
