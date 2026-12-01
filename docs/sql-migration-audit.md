# CampusConnect: SQL Migration Static Code & Security Audit

This document presents a comprehensive static analysis and security verification of all SQL migrations and seed scripts in the `supabase/` directory.

---

## 1. Migration Inventory & Execution Dependency Graph

All migration files are ordered sequentially using standardized UTC timestamps:

```
20261129000001_initial_schema.sql
  └── Defines: Extensions, 12 custom enums, 16 base tables, PKs, FKs, indexes
        │
20261129000002_auth_triggers_and_functions.sql
  └── Defines: set_updated_at(), is_admin(), is_admin_or_officer(), handle_new_user(), recalculate_profile_completion()
        │
20261129000003_business_rules_and_history.sql
  └── Defines: validate_application_submission(), sync_drive_applications_count(), log_application_status_change(), prevent_role_modification(), broadcast_announcement_notifications()
        │
20261129000004_row_level_security.sql
  └── Defines: Enables RLS on all 16 tables; 35 explicit CRUD access policies
        │
20261129000005_storage_buckets_and_policies.sql
  └── Defines: storage.buckets (resumes, company-logos, avatars) and storage.objects RLS policies
        │
seed.sql
  └── Populates: Initial technical skills, portal settings, 6 recruiting companies, 4 placement drives, 3 announcements
```

---

## 2. Table-by-Table Structural & Constraint Audit

| # | Table Name | Primary Key | Foreign Keys & Cascading Rules | Unique & Check Constraints | Indexes |
|---|---|---|---|---|---|
| 1 | `profiles` | `id` (UUID) | `REFERENCES auth.users(id) ON DELETE CASCADE` | `student_id UNIQUE`, `email UNIQUE`, `cgpa <= 10.00`, `profile_completion <= 100` | 5 B-tree indexes (`role`, `department`, `graduation_year`, `cgpa`, `placement_status`) |
| 2 | `skills` | `id` (UUID) | None | `name UNIQUE`, `category` enum | 2 indexes (`category`, `name`) |
| 3 | `student_skills` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE`<br>`skill_id -> skills(id) ON DELETE CASCADE` | `UNIQUE(student_id, skill_id)` | 2 indexes (`student_id`, `skill_id`) |
| 4 | `student_projects` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE` | `title NOT NULL`, `description NOT NULL` | 1 index (`student_id`) |
| 5 | `certifications` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE` | `issue_date NOT NULL` | 1 index (`student_id`) |
| 6 | `experiences` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE` | `start_date NOT NULL` | 1 index (`student_id`) |
| 7 | `companies` | `id` (UUID) | None | `name UNIQUE` | 2 indexes (`industry`, `name`) |
| 8 | `placement_drives` | `id` (UUID) | `company_id -> companies(id) ON DELETE RESTRICT` | `min_cgpa <= 10.00`, `ctc >= 0.00`, `openings >= 1` | 4 indexes (`company_id`, `is_active`, `application_deadline`, `min_cgpa`) |
| 9 | `bookmarks` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE`<br>`drive_id -> placement_drives(id) ON DELETE CASCADE` | `UNIQUE(student_id, drive_id)` | 2 indexes (`student_id`, `drive_id`) |
| 10 | `applications` | `id` (UUID) | `student_id -> profiles(id) ON DELETE RESTRICT`<br>`drive_id -> placement_drives(id) ON DELETE RESTRICT` | `UNIQUE(student_id, drive_id)`<br>`UNIQUE(id, student_id)` | 4 indexes (`student_id`, `drive_id`, `status`, `applied_date`) |
| 11 | `application_status_history` | `id` (UUID) | `application_id -> applications(id) ON DELETE CASCADE`<br>`changed_by -> profiles(id) ON DELETE SET NULL` | `stage NOT NULL`, `new_status NOT NULL` | 2 indexes (`application_id`, `created_at`) |
| 12 | `interviews` | `id` (UUID) | `(application_id, student_id) -> applications(id, student_id) ON DELETE CASCADE`<br>`drive_id -> placement_drives(id) ON DELETE RESTRICT` | Composite FK enforces interview student matches application student | 5 indexes (`student_id`, `application_id`, `drive_id`, `status`, `date`) |
| 13 | `notifications` | `id` (UUID) | `student_id -> profiles(id) ON DELETE CASCADE` | `category NOT NULL`, `is_read NOT NULL` | 3 indexes (`student_id`, `is_read`, `created_at`) |
| 14 | `announcements` | `id` (UUID) | `created_by -> profiles(id) ON DELETE SET NULL` | `priority NOT NULL`, `category NOT NULL` | 3 indexes (`published_at`, `priority`, `category`) |
| 15 | `audit_logs` | `id` (UUID) | `actor_id -> profiles(id) ON DELETE SET NULL` | Append-only; no modification triggers | 3 indexes (`actor_id`, `entity_type/id`, `created_at`) |
| 16 | `portal_settings` | `id` (INTEGER) | None | `CHECK (id = 1)` Singleton enforcement | Primary key index |

---

## 3. Critical Security Audit Findings & Fixes

### 3.1 Search Path Hijacking in `SECURITY DEFINER` Functions (RESOLVED)
- **Vulnerability**: In PostgreSQL, functions created with `SECURITY DEFINER` execute with the authority of the creating role (typically `postgres` or `supabase_admin`). If a function does not set an explicit `search_path`, an attacker could manipulate schema resolution to execute arbitrary code.
- **Remediation**: All 8 `SECURITY DEFINER` functions have been hardened with:
  ```sql
  SET search_path = public, pg_temp;
  ```
- **Audited Functions**:
  1. `public.is_admin()`
  2. `public.is_placement_officer()`
  3. `public.is_admin_or_officer()`
  4. `public.handle_new_user()`
  5. `public.recalculate_profile_completion()`
  6. `public.validate_application_submission()`
  7. `public.sync_drive_applications_count()`
  8. `public.log_application_status_change()`
  9. `public.prevent_role_modification()`
  10. `public.broadcast_announcement_notifications()`

### 3.2 Helper Function Execution Permissions (RESOLVED)
- **Finding**: PostgreSQL functions default to granting `EXECUTE` to `PUBLIC`.
- **Remediation**: Added explicit revoking and granting in migration 002:
  ```sql
  REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
  GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.is_placement_officer() FROM PUBLIC;
  GRANT EXECUTE ON FUNCTION public.is_placement_officer() TO authenticated, service_role;

  REVOKE EXECUTE ON FUNCTION public.is_admin_or_officer() FROM PUBLIC;
  GRANT EXECUTE ON FUNCTION public.is_admin_or_officer() TO authenticated, service_role;
  ```

### 3.3 Protection Against Privilege Escalation (VERIFIED)
- In `handle_new_user()`, `NEW.raw_user_meta_data->>'role'` is strictly ignored; `role` is hardcoded to `'student'`.
- In `prevent_role_modification()`, any `UPDATE` on `profiles` that alters `role` checks `public.is_admin()`. Attempts by non-admins to alter roles raise an immediate PostgreSQL exception.

---

## 4. Business Rule Implementation Integrity

1. **One Application Per Student Per Drive**:
   - Primary defense: `CONSTRAINT uq_student_drive_application UNIQUE (student_id, drive_id)` on `applications`.
   - Re-applying raises error `23505 (unique_violation)`.
2. **Eligibility Validation**:
   - `validate_application_submission()` trigger verifies:
     - Drive `is_active = TRUE`.
     - `application_deadline >= NOW()`.
     - Student `cgpa >= drive.min_cgpa`.
     - Student `department = ANY(drive.eligible_departments)`.
     - Null-safe check added: `student_record.department IS NULL OR NOT (...)`.
3. **Application Status History**:
   - `log_application_status_change()` fires automatically `AFTER UPDATE OF status ON applications`.
   - Automatically populates `application_status_history` and notifies student.
4. **Historical Record Preservation**:
   - `ON DELETE RESTRICT` prevents accidental cascade deletion of applications and interviews when drives or companies are removed.

---

## 5. Seed Data Static Audit

- **Foreign Key Validity**:
  - `companies`: 6 records with deterministic UUIDs (`c1000000-0000-0000-0000-000000000001` to `0006`).
  - `placement_drives`: 4 records referencing valid company UUIDs (`c1...01`, `02`, `03`, `04`).
  - `announcements`: `created_by` is left NULL, preventing foreign key failures prior to user creation.
- **Re-run Idempotency**:
  - All inserts use `ON CONFLICT (id) DO NOTHING` or `ON CONFLICT (name) DO UPDATE`.
  - Re-running `seed.sql` produces zero duplicate rows and zero constraint errors.
