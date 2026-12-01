# CampusConnect: Authentication, Authorization & Row-Level Security (RLS) Plan

This document establishes the security architecture and Row-Level Security (RLS) policies for CampusConnect on **Supabase PostgreSQL** and the Node.js/Express backend.

---

## 1. Identity & Role Architecture

### 1.1 Supabase Auth & Profile Association
- Supabase Auth manages credentials, email verification, passwords, and sessions in `auth.users`.
- Every user has a corresponding row in `public.profiles` with the same `id` (UUID).
- A PostgreSQL security definer trigger automatically provisions a `profiles` record upon user sign-up:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    name,
    email,
    role,
    university,
    placement_status,
    profile_completion
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'student', -- Strict default: All public sign-ups are students
    'Vivekananda Global University',
    'not_placed',
    50
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### 1.2 Non-Bypassable Role Protection
> [!CRITICAL]
> **Strict Role Assignment Rule**: Users can **never** assign themselves the `'admin'` role through public registration or profile updates.

1. **Database Prevention**: The `handle_new_user()` trigger hardcodes `'student'`. Any client-supplied `role: 'admin'` in `raw_user_meta_data` is ignored.
2. **API Layer Prevention**: The `PATCH /api/v1/students/:id` endpoint strips or rejects any updates to the `role` field.
3. **Admin Provisioning Strategy**:
   - Initial administrators are provisioned via database seed scripts or Supabase Dashboard SQL editor:
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@vgu.ac.in';
     ```
   - Subsequent administrator onboarding must be executed by an existing administrator through a dedicated protected backend RPC requiring super-admin authority.

---

## 2. Token Verification & Middleware Strategy

### 2.1 Backend JWT Validation
Every incoming request to protected API routes passes through the `authenticateToken` middleware:

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: 'student' | 'admin';
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET!;
    const decoded = jwt.verify(token, supabaseSecret) as any;
    
    // Fetch profile role from PostgreSQL
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, email, role')
      .eq('id', decoded.sub)
      .single();

    if (!profile) {
      return res.status(401).json({ message: 'User profile does not exist' });
    }

    req.user = {
      id: profile.id,
      email: profile.email,
      role: profile.role
    };

    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token' });
  }
};
```

### 2.2 Role Guard Middleware
```typescript
export const requireRole = (role: 'student' | 'admin') => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        message: 'Access forbidden: Insufficient administrative privileges'
      });
    }
    next();
  };
};
```

---

## 3. Comprehensive Row-Level Security (RLS) Policies

Every table in PostgreSQL has RLS enabled: `ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;`.

### Helper Function: `is_admin()`
```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;
```

---

### 3.1 `profiles`
```sql
-- Students can view their own profile; Admins can view all profiles
CREATE POLICY "profiles_select_policy" ON profiles
  FOR SELECT
  USING (auth.uid() = id OR is_admin());

-- Students can update their own personal info (role cannot be changed by policy)
CREATE POLICY "profiles_update_policy" ON profiles
  FOR UPDATE
  USING (auth.uid() = id OR is_admin())
  WITH CHECK (
    (is_admin()) OR 
    (auth.uid() = id AND role = 'student')
  );
```

### 3.2 `skills` & `student_skills`
```sql
-- Skills master list readable by all authenticated users; writable by admin
CREATE POLICY "skills_select" ON skills FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "skills_admin_all" ON skills FOR ALL USING (is_admin());

-- Student skills: owner or admin can read; only owner can edit
CREATE POLICY "student_skills_select" ON student_skills
  FOR SELECT USING (auth.uid() = student_id OR is_admin());

CREATE POLICY "student_skills_modify" ON student_skills
  FOR ALL USING (auth.uid() = student_id);
```

### 3.3 `student_projects`, `certifications`, `experiences`
```sql
-- Projects
CREATE POLICY "projects_select" ON student_projects FOR SELECT USING (auth.uid() = student_id OR is_admin());
CREATE POLICY "projects_modify" ON student_projects FOR ALL USING (auth.uid() = student_id);

-- Certifications
CREATE POLICY "certifications_select" ON certifications FOR SELECT USING (auth.uid() = student_id OR is_admin());
CREATE POLICY "certifications_modify" ON certifications FOR ALL USING (auth.uid() = student_id);

-- Experiences
CREATE POLICY "experiences_select" ON experiences FOR SELECT USING (auth.uid() = student_id OR is_admin());
CREATE POLICY "experiences_modify" ON experiences FOR ALL USING (auth.uid() = student_id);
```

### 3.4 `companies` & `placement_drives`
```sql
-- Companies: Students see active; Admin sees all
CREATE POLICY "companies_select" ON companies
  FOR SELECT TO authenticated
  USING (is_active = TRUE OR is_admin());

CREATE POLICY "companies_admin_manage" ON companies
  FOR ALL USING (is_admin());

-- Placement Drives: Students see active drives; Admin sees all
CREATE POLICY "drives_select" ON placement_drives
  FOR SELECT TO authenticated
  USING (is_active = TRUE OR is_admin());

CREATE POLICY "drives_admin_manage" ON placement_drives
  FOR ALL USING (is_admin());
```

### 3.5 `bookmarks`
```sql
-- Private to student
CREATE POLICY "bookmarks_owner_all" ON bookmarks
  FOR ALL USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);
```

### 3.6 `applications` & `application_status_history`
```sql
-- Students see only their own applications; Admins see all applications
CREATE POLICY "applications_select" ON applications
  FOR SELECT USING (auth.uid() = student_id OR is_admin());

-- Students can insert applications for themselves only
CREATE POLICY "applications_insert" ON applications
  FOR INSERT WITH CHECK (
    auth.uid() = student_id AND
    EXISTS (
      SELECT 1 FROM placement_drives
      WHERE id = drive_id AND is_active = TRUE AND application_deadline >= NOW()
    )
  );

-- Only Admins can update application status or notes
CREATE POLICY "applications_update" ON applications
  FOR UPDATE USING (is_admin());

-- Status History: Student can read their own; Admin reads all; Insert by Admin/Trigger
CREATE POLICY "app_history_select" ON application_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM applications a
      WHERE a.id = application_id AND (a.student_id = auth.uid() OR is_admin())
    )
  );

CREATE POLICY "app_history_insert" ON application_status_history
  FOR INSERT WITH CHECK (is_admin());
```

### 3.7 `interviews`
```sql
-- Student can see own interviews; Admin can see all
CREATE POLICY "interviews_select" ON interviews
  FOR SELECT USING (auth.uid() = student_id OR is_admin());

-- Only Admins can schedule or modify interviews
CREATE POLICY "interviews_admin_manage" ON interviews
  FOR ALL USING (is_admin());
```

### 3.8 `notifications` & `announcements`
```sql
-- Notifications: Strictly private to the recipient student
CREATE POLICY "notifications_select" ON notifications
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

-- Announcements: Readable by authenticated; Managed by Admin
CREATE POLICY "announcements_select" ON announcements
  FOR SELECT TO authenticated
  USING (
    target_audience = 'All' OR
    is_admin() OR
    (target_audience = 'Students') OR
    (target_audience = 'Specific Department' AND department = (SELECT department FROM profiles WHERE id = auth.uid()))
  );

CREATE POLICY "announcements_admin_manage" ON announcements
  FOR ALL USING (is_admin());
```

### 3.9 `audit_logs` & `portal_settings`
```sql
-- Audit Logs: Admin read-only; No client can update or delete
CREATE POLICY "audit_logs_select" ON audit_logs FOR SELECT USING (is_admin());

-- Settings: Authenticated read; Admin update
CREATE POLICY "settings_select" ON portal_settings FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "settings_admin_update" ON portal_settings FOR UPDATE USING (is_admin());
```

---

## 4. Supabase Storage Bucket Security

### 4.1 Bucket Policies

1. **`resumes` Bucket (Private)**:
   - Path convention: `resumes/{student_id}/{filename}.pdf`
   - **Upload Policy**: `auth.uid()::text = (storage.foldername(name))[1]`
   - **Read Policy**: Owner (`auth.uid()::text = (storage.foldername(name))[1]`) OR `is_admin()`.
   - Access via time-limited signed URLs (default 1-hour expiration) generated by the backend API.

2. **`company-logos` Bucket (Public Read)**:
   - Path convention: `logos/{company_id}/{filename}`
   - **Read Policy**: Public `anon` and `authenticated`.
   - **Write Policy**: `is_admin()`.

3. **`avatars` Bucket (Public Read)**:
   - Path convention: `avatars/{user_id}/{filename}`
   - **Read Policy**: Public.
   - **Write Policy**: Owner (`auth.uid()::text = (storage.foldername(name))[1]`) OR `is_admin()`.
