# CampusConnect: Row-Level Security (RLS) Policy Audit

This document details the Row-Level Security (RLS) audit for all 16 tables in the CampusConnect PostgreSQL database schema and the 3 Supabase Storage buckets.

---

## 1. RLS Architecture & Recursion Prevention

### Non-Recursive Privilege Checking
In Supabase PostgreSQL, a common issue occurs when an RLS policy on `profiles` attempts to query `profiles` to check if `role = 'admin'`. This causes an infinite recursive query loop, resulting in `500 Internal Server Error` or query timeout.

**Resolution Implemented**:
We implemented `public.is_admin()` and `public.is_admin_or_officer()` as `SECURITY DEFINER STABLE` functions:
```sql
CREATE OR REPLACE FUNCTION public.is_admin_or_officer()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND (role = 'admin' OR role = 'placement_officer')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;
```
Because these functions run with security definer privileges and an explicit `search_path`, they evaluate the caller's role without triggering policy recursion on the `profiles` table.

---

## 2. Table-by-Table RLS Policy Matrix

| # | Table Name | RLS Enabled | SELECT Policy | INSERT Policy | UPDATE Policy | DELETE Policy | Roles |
|---|---|---|---|---|---|---|---|
| 1 | `profiles` | **YES** | `auth.uid() = id OR is_admin_or_officer()` | `is_admin_or_officer()` (trigger bypasses for self) | Owner: self-update student info;<br>Admin: full update | Disabled | Student, Officer, Admin |
| 2 | `skills` | **YES** | `TRUE` (all authenticated) | `is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | All read, Admin write |
| 3 | `student_skills` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | Student own, Admin moderate |
| 4 | `student_projects` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | Student own, Admin moderate |
| 5 | `certifications` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | Student own, Admin moderate |
| 6 | `experiences` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid() OR is_admin_or_officer()` | Student own, Admin moderate |
| 7 | `companies` | **YES** | `is_active = TRUE OR is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | Student read active; Admin manage |
| 8 | `placement_drives` | **YES** | `is_active = TRUE OR is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | Student read active; Admin manage |
| 9 | `bookmarks` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid()` | `student_id = auth.uid()` | `student_id = auth.uid()` | Student private |
| 10 | `applications` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `student_id = auth.uid()` | `is_admin_or_officer()` | **Disabled** (Prevent accidental deletion) | Student apply/read; Admin evaluate |
| 11 | `application_status_history` | **YES** | `is_admin_or_officer() OR EXISTS(application.student_id = auth.uid())` | `is_admin_or_officer()` (trigger handles) | **Disabled** (Immutable) | **Disabled** (Immutable) | Student read own; Admin/Trigger insert |
| 12 | `interviews` | **YES** | `student_id = auth.uid() OR is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | Student read own; Admin schedule/update |
| 13 | `notifications` | **YES** | `student_id = auth.uid()` | `is_admin_or_officer()` | `student_id = auth.uid()` | `student_id = auth.uid() OR is_admin_or_officer()` | Student private; Admin/Trigger insert |
| 14 | `announcements` | **YES** | `target = 'All' OR is_admin_or_officer() OR (target = 'Specific Department' AND dept = student.dept)` | `is_admin_or_officer()` | `is_admin_or_officer()` | `is_admin_or_officer()` | Filtered student read; Admin manage |
| 15 | `audit_logs` | **YES** | `is_admin()` | `is_admin_or_officer()` | **Disabled** (Append-only) | **Disabled** (Append-only) | Admin read-only; Officer insert |
| 16 | `portal_settings` | **YES** | `TRUE` (all authenticated) | **Disabled** (Singleton) | `is_admin()` | **Disabled** (Singleton) | Authenticated read; Admin only update |

---

## 3. Storage Bucket Access Security

### 3.1 `resumes` Bucket (Private)
- **Visibility**: `public: false`
- **Allowed MIME Types**: `application/pdf`, `.docx`
- **Max File Size**: 5 MB
- **Folder Structure**: `resumes/{student_id}/{filename}`
- **Policies**:
  - `SELECT`: `(auth.uid())::text = (storage.foldername(name))[1] OR is_admin_or_officer()`
  - `INSERT`: `(auth.uid())::text = (storage.foldername(name))[1]`
  - `UPDATE`: `(auth.uid())::text = (storage.foldername(name))[1]`
  - `DELETE`: `(auth.uid())::text = (storage.foldername(name))[1]`
- **Privacy Audit**: Direct unauthenticated URL access is blocked. Time-limited signed URLs (1-hour expiration) are required for download.

### 3.2 `company-logos` Bucket (Public Read)
- **Visibility**: `public: true`
- **Allowed MIME Types**: `image/png`, `image/jpeg`, `image/svg+xml`, `image/webp`
- **Max File Size**: 2 MB
- **Policies**:
  - `SELECT`: `TRUE` (public read for campus display)
  - `INSERT/UPDATE/DELETE`: `is_admin_or_officer()`

### 3.3 `avatars` Bucket (Public Read)
- **Visibility**: `public: true`
- **Max File Size**: 2 MB
- **Policies**:
  - `SELECT`: `TRUE`
  - `INSERT/UPDATE/DELETE`: `(auth.uid())::text = (storage.foldername(name))[1] OR is_admin_or_officer()`

---

## 4. Key Security Confirmations

1. **Service-Role Key Protection**:
   - The Supabase service-role key is **never** embedded or exposed to the Angular frontend.
   - Angular applications only receive the public `SUPABASE_ANON_KEY`, ensuring that client requests are strictly bound to RLS policies.
2. **Student Data Isolation**:
   - A student attempting to query `SELECT * FROM applications` or `/api/v1/applications` only receives records where `student_id = auth.uid()`.
   - Direct database access via PostgREST cannot leak other candidates' applications or interview feedback.
