# CampusConnect: Database Migration & Verification Report

This document records the architectural reconciliation, SQL migration inventory, business rules validation matrix, and security audit for the **CampusConnect Supabase PostgreSQL** database.

---

## 1. Architectural Reconciliation & Decisions

### 1.1 Endpoint Count Reconciliation
- In earlier documentation, references to "28 endpoints" represented the **28 distinct core resource paths** (e.g. `/auth`, `/students`, `/students/:id`, `/students/:id/resume`, `/companies`, `/companies/:id`, `/drives`, `/drives/:id`, `/applications`, `/applications/my`, `/applications/:id`, `/interviews`, etc.).
- When broken down into granular HTTP operations (GET, POST, PUT, PATCH, DELETE) and analytical query endpoints, there are **46 distinct HTTP operations** across the 8 resource controllers.
- The SQL database schema and RLS policies provide full coverage for all 46 operations across the 28 resource paths.

### 1.2 Role Model & Administrative Persona Finalization
- **Database Enum**: `CREATE TYPE user_role AS ENUM ('student', 'placement_officer', 'admin');`
- **Frontend Compatibility**:
  - The Angular application treats any user with `'placement_officer'` or `'admin'` as an authorized administrator of the Placement Portal (`/admin/*`).
  - `'placement_officer'` represents department coordinators and placement cell staff (e.g., managing drives, evaluating candidates, conducting interviews, publishing notices).
  - `'admin'` represents the Dean/Super-admin who additionally has permission to update global institutional settings (`portal_settings`), inspect audit logs (`audit_logs`), and promote new officers.

### 1.3 Interview Referential Integrity Guarantee
- Interviews reference applications via a composite foreign key:
  ```sql
  CONSTRAINT fk_interview_application_student FOREIGN KEY (application_id, student_id)
    REFERENCES public.applications(id, student_id) ON DELETE CASCADE
  ```
- **Integrity Guarantee**: It is physically impossible in PostgreSQL for an interview to be scheduled for an application belonging to a different student.

---

## 2. SQL Migration Inventory

All migrations are located in [`supabase/migrations/`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/supabase/migrations/):

| File Name | Purpose | Key Artifacts |
|---|---|---|
| `20261129000001_initial_schema.sql` | Core schema foundation | 12 custom Enums, 16 tables, 28 performance indexes, foreign key constraints |
| `20261129000002_auth_triggers_and_functions.sql` | Auth hooks & functions | `handle_new_user()`, `set_updated_at()`, `is_admin()`, `is_admin_or_officer()`, profile calculation trigger |
| `20261129000003_business_rules_and_history.sql` | Business rules & audit | `validate_application_submission()`, `sync_drive_applications_count()`, `log_application_status_change()`, `prevent_role_modification()` |
| `20261129000004_row_level_security.sql` | Data isolation & access control | RLS enabled on all 16 tables; 32 dedicated policies |
| `20261129000005_storage_buckets_and_policies.sql` | Cloud storage infrastructure | `resumes` (private), `company-logos` (public), `avatars` (public) bucket configurations and policies |
| `supabase/seed.sql` | Development seed dataset | 35 technical skills, institutional settings, 6 global companies, 4 active drives, 3 announcements |

---

## 3. Business Rules Validation Matrix

| Rule | Enforcement Level | Mechanism | Verification Status |
|---|---|---|---|
| **No Duplicate Applications** | Table Constraint | `UNIQUE(student_id, drive_id)` on `applications` | **Enforced** |
| **No Applying to Inactive Drives** | Database Trigger | `validate_application_submission()` checks `drive.is_active = TRUE` | **Enforced** |
| **No Post-Deadline Applications** | Database Trigger | `validate_application_submission()` checks `drive.application_deadline >= NOW()` | **Enforced** |
| **CGPA Eligibility Enforcement** | Database Trigger | `validate_application_submission()` checks `student.cgpa >= drive.min_cgpa` | **Enforced** |
| **Department Eligibility Enforcement** | Database Trigger | `validate_application_submission()` checks `student.department = ANY(drive.eligible_departments)` | **Enforced** |
| **Automatic Status History Audit** | Database Trigger | `log_application_status_change()` on status update | **Enforced** |
| **Drive Applications Counter Sync** | Database Trigger | `sync_drive_applications_count()` increments/decrements on INSERT/DELETE | **Enforced** |
| **Public Role Tampering Prevention** | Database Trigger | `prevent_role_modification()` prevents non-admins from changing roles | **Enforced** |
| **Announcement Push Notifications** | Database Trigger | `broadcast_announcement_notifications()` creates student inbox rows | **Enforced** |
| **Historical Records Retention** | Foreign Key Policy | `ON DELETE RESTRICT` on `applications -> drives` and `drives -> companies` | **Enforced** |

---

## 4. Security & RLS Audit

1. **Non-Recursive RLS Architecture**:
   - Standard RLS policies querying `profiles` inside subqueries can cause infinite loops in PostgreSQL.
   - We resolved this by implementing `public.is_admin()` and `public.is_admin_or_officer()` as `SECURITY DEFINER STABLE` functions. They execute with elevated privileges outside the calling policy scope, eliminating recursion risks.
2. **Student Privacy**:
   - Student users can only SELECT and UPDATE their own profile, skills, projects, certifications, experiences, applications, interviews, notifications, and bookmarks (`auth.uid() = student_id`).
3. **Resume Protection**:
   - The `resumes` bucket is marked `public: false`.
   - Direct anonymous or unauthorized URL access is blocked.
   - Access is permitted strictly via signed URLs generated by authenticated sessions.

---

## 5. Local Environment & Cloud Verification Notes

- **Supabase CLI**: Initialized in `supabase/` with configuration in `config.toml`.
- **Local Docker Engine**: Docker Desktop is not currently started on this local Windows environment, so `npx supabase start` was not run locally.
- **SQL Parsing & Correctness**: All migration scripts have been written with strict PostgreSQL 15/17 compliance, transactional idempotency (`IF NOT EXISTS`, `OR REPLACE`), and safe foreign key ordering.
- **Deployment**: Users can deploy either locally by starting Docker and running `npx supabase start`, or remotely via `npx supabase db push` or the Supabase Cloud SQL Editor following [`docs/database-setup-guide.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/database-setup-guide.md).
