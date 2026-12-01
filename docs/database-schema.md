# CampusConnect: PostgreSQL Database Schema Specification

This document defines the complete production database schema for CampusConnect on **Supabase PostgreSQL**. It incorporates normalization, constraints, foreign keys, data types, indexes, and cascading behaviors tailored to the Angular 19 frontend requirements.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    auth_users ||--|| profiles : "1:1 identity"
    profiles ||--o{ student_skills : "has"
    skills ||--o{ student_skills : "categorizes"
    profiles ||--o{ student_projects : "owns"
    profiles ||--o{ certifications : "holds"
    profiles ||--o{ experiences : "logged"
    profiles ||--o{ bookmarks : "saves"
    profiles ||--o{ applications : "submits"
    profiles ||--o{ notifications : "receives"
    
    companies ||--o{ placement_drives : "publishes"
    placement_drives ||--o{ bookmarks : "saved in"
    placement_drives ||--o{ applications : "receives"
    
    applications ||--o{ application_status_history : "tracks"
    applications ||--o{ interviews : "spawns"
    profiles ||--o{ interviews : "participates"
    placement_drives ||--o{ interviews : "relates"
    
    profiles ||--o{ announcements : "authored"
    profiles ||--o{ audit_logs : "performed"
    portal_settings {
        int id PK
        string university_name
        string academic_year
        numeric min_cgpa
        int max_backlogs
        boolean allow_multiple_offers
    }
```

---

## 2. Custom Enumerations

```sql
CREATE TYPE user_role AS ENUM ('student', 'admin');

CREATE TYPE placement_status_enum AS ENUM ('not_placed', 'applied', 'shortlisted', 'placed');

CREATE TYPE job_type_enum AS ENUM ('Full-time', 'Internship', 'Part-time', 'Contract');

CREATE TYPE application_status_enum AS ENUM (
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected'
);

CREATE TYPE stage_status_enum AS ENUM ('completed', 'current', 'pending');

CREATE TYPE interview_mode_enum AS ENUM ('Online', 'In-person', 'Hybrid');

CREATE TYPE interview_status_enum AS ENUM ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled');

CREATE TYPE notification_category_enum AS ENUM ('Announcement', 'Application', 'Interview', 'Drive', 'Deadline');

CREATE TYPE announcement_category_enum AS ENUM ('General', 'Placement Drive', 'Interview', 'Important Notice');

CREATE TYPE announcement_priority_enum AS ENUM ('High', 'Medium', 'Low');

CREATE TYPE target_audience_enum AS ENUM ('All', 'Students', 'Specific Department');

CREATE TYPE skill_category_enum AS ENUM ('skill', 'language', 'framework', 'tool');
```

---

## 3. Tables & Schema Definitions

### 3.1 `profiles`
Links 1:1 with `auth.users`. Holds identity, demographics, and academic status.

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'student',
  student_id VARCHAR(50) UNIQUE, -- Roll number e.g. 24CSA2BC172 (NULL for staff/admin)
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  dob DATE,
  address TEXT,
  university VARCHAR(255) NOT NULL DEFAULT 'Vivekananda Global University',
  course VARCHAR(100),
  department VARCHAR(100),
  specialization VARCHAR(100),
  semester SMALLINT DEFAULT 1 CHECK (semester >= 1 AND semester <= 12),
  cgpa NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (cgpa >= 0.00 AND cgpa <= 10.00),
  tenth_percent NUMERIC(4, 2) DEFAULT 0.00 CHECK (tenth_percent >= 0.00 AND tenth_percent <= 100.00),
  twelfth_percent NUMERIC(4, 2) DEFAULT 0.00 CHECK (twelfth_percent >= 0.00 AND twelfth_percent <= 100.00),
  graduation_year INTEGER NOT NULL DEFAULT 2027,
  resume_url TEXT,
  profile_completion SMALLINT NOT NULL DEFAULT 50 CHECK (profile_completion >= 0 AND profile_completion <= 100),
  placement_status placement_status_enum NOT NULL DEFAULT 'not_placed',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Admin Filtering and Analytics
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_department ON profiles(department);
CREATE INDEX idx_profiles_graduation_year ON profiles(graduation_year);
CREATE INDEX idx_profiles_cgpa ON profiles(cgpa);
CREATE INDEX idx_profiles_placement_status ON profiles(placement_status);
```

### 3.2 `skills` & `student_skills`
Normalized taxonomy separating core competencies, languages, frameworks, and developer tools.

```sql
CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  category skill_category_enum NOT NULL DEFAULT 'skill',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_skills_category ON skills(category);
CREATE INDEX idx_skills_name ON skills(name);

CREATE TABLE student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_skill UNIQUE (student_id, skill_id)
);

CREATE INDEX idx_student_skills_student ON student_skills(student_id);
CREATE INDEX idx_student_skills_skill ON student_skills(skill_id);
```

### 3.3 `student_projects`, `certifications`, `experiences`

```sql
CREATE TABLE student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_student_projects_student ON student_projects(student_id);

CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  issue_date DATE NOT NULL,
  credential_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_certifications_student ON certifications(student_id);

CREATE TABLE experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  organization VARCHAR(255) NOT NULL,
  role VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE, -- NULL indicates current role
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_experiences_student ON experiences(student_id);
```

### 3.4 `companies` & `placement_drives`

```sql
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  industry VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  website VARCHAR(255),
  headquarters VARCHAR(255),
  contact_email VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255) NOT NULL,
  logo VARCHAR(10) NOT NULL, -- Short logo avatar (e.g., 'G', 'MS', 'A')
  logo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_companies_industry ON companies(industry);
CREATE INDEX idx_companies_name ON companies(name);

CREATE TABLE placement_drives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  job_title VARCHAR(255) NOT NULL,
  job_description TEXT NOT NULL,
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  qualifications TEXT[] NOT NULL DEFAULT '{}',
  eligible_departments TEXT[] NOT NULL,
  min_cgpa NUMERIC(3, 2) NOT NULL DEFAULT 6.00 CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  ctc NUMERIC(5, 2) NOT NULL CHECK (ctc >= 0.00), -- In LPA
  location VARCHAR(255) NOT NULL,
  job_type job_type_enum NOT NULL DEFAULT 'Full-time',
  application_deadline TIMESTAMPTZ NOT NULL,
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings >= 1),
  selection_process TEXT[] NOT NULL DEFAULT '{}',
  important_dates JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placement_drives_company ON placement_drives(company_id);
CREATE INDEX idx_placement_drives_active ON placement_drives(is_active);
CREATE INDEX idx_placement_drives_deadline ON placement_drives(application_deadline);
CREATE INDEX idx_placement_drives_min_cgpa ON placement_drives(min_cgpa);
```

### 3.5 `bookmarks`

```sql
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  drive_id UUID NOT NULL REFERENCES placement_drives(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_drive_bookmark UNIQUE (student_id, drive_id)
);

CREATE INDEX idx_bookmarks_student ON bookmarks(student_id);
CREATE INDEX idx_bookmarks_drive ON bookmarks(drive_id);
```

### 3.6 `applications` & `application_status_history`

```sql
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  drive_id UUID NOT NULL REFERENCES placement_drives(id) ON DELETE RESTRICT,
  status application_status_enum NOT NULL DEFAULT 'Applied',
  applied_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_drive_application UNIQUE (student_id, drive_id)
);

CREATE INDEX idx_applications_student ON applications(student_id);
CREATE INDEX idx_applications_drive ON applications(drive_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_applied_date ON applications(applied_date);

CREATE TABLE application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  previous_status application_status_enum,
  new_status application_status_enum NOT NULL,
  stage VARCHAR(100) NOT NULL,
  stage_status stage_status_enum NOT NULL DEFAULT 'completed',
  changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_app_history_app ON application_status_history(application_id);
CREATE INDEX idx_app_history_created_at ON application_status_history(created_at);
```

### 3.7 `interviews`

```sql
CREATE TABLE interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  drive_id UUID NOT NULL REFERENCES placement_drives(id) ON DELETE RESTRICT,
  round VARCHAR(100) NOT NULL,
  date DATE NOT NULL,
  time VARCHAR(50) NOT NULL,
  mode interview_mode_enum NOT NULL DEFAULT 'Online',
  meeting_link TEXT,
  venue TEXT,
  status interview_status_enum NOT NULL DEFAULT 'Scheduled',
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_interviews_student ON interviews(student_id);
CREATE INDEX idx_interviews_application ON interviews(application_id);
CREATE INDEX idx_interviews_drive ON interviews(drive_id);
CREATE INDEX idx_interviews_status ON interviews(status);
CREATE INDEX idx_interviews_date ON interviews(date);
```

### 3.8 `notifications` & `announcements`

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category notification_category_enum NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_student ON notifications(student_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

CREATE TABLE announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category announcement_category_enum NOT NULL DEFAULT 'General',
  priority announcement_priority_enum NOT NULL DEFAULT 'Medium',
  target_audience target_audience_enum NOT NULL DEFAULT 'All',
  department VARCHAR(100),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  author VARCHAR(255) NOT NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_announcements_published_at ON announcements(published_at);
CREATE INDEX idx_announcements_priority ON announcements(priority);
CREATE INDEX idx_announcements_category ON announcements(category);
```

### 3.9 `audit_logs` & `portal_settings`

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(100) NOT NULL,
  payload JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

CREATE TABLE portal_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1), -- Enforces Singleton row
  university_name VARCHAR(255) NOT NULL DEFAULT 'Vivekananda Global University',
  location VARCHAR(255) NOT NULL DEFAULT 'Jaipur, Rajasthan',
  website VARCHAR(255) NOT NULL DEFAULT 'https://vgu.ac.in',
  placement_email VARCHAR(255) NOT NULL DEFAULT 'placement@vgu.ac.in',
  academic_year VARCHAR(50) NOT NULL DEFAULT '2026–27',
  min_cgpa NUMERIC(3, 2) NOT NULL DEFAULT 6.00 CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
  max_backlogs INTEGER NOT NULL DEFAULT 0 CHECK (max_backlogs >= 0),
  placement_season_start DATE NOT NULL DEFAULT '2026-11-01',
  placement_season_end DATE NOT NULL DEFAULT '2027-04-30',
  allow_multiple_offers BOOLEAN NOT NULL DEFAULT FALSE,
  send_email_on_application BOOLEAN NOT NULL DEFAULT TRUE,
  send_email_on_shortlist BOOLEAN NOT NULL DEFAULT TRUE,
  send_email_on_interview BOOLEAN NOT NULL DEFAULT TRUE,
  send_sms_reminders BOOLEAN NOT NULL DEFAULT FALSE,
  daily_digest BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Integrity and Deletion Safety Matrix

| Parent Entity | Child Entity | Foreign Key Policy | Rationale |
|---|---|---|---|
| `auth.users` | `profiles` | `ON DELETE CASCADE` | Removing auth user purges personal profile. |
| `profiles` | `student_skills` | `ON DELETE CASCADE` | Skills mapping is personal to student. |
| `profiles` | `student_projects` | `ON DELETE CASCADE` | Projects are student-owned portfolio items. |
| `profiles` | `applications` | `ON DELETE RESTRICT` | **Critical**: Institutional placement audit records cannot be deleted if student is archived. |
| `companies` | `placement_drives` | `ON DELETE RESTRICT` | **Critical**: Company record cannot be wiped if historical placement drives exist. Use `is_active = FALSE` instead. |
| `placement_drives` | `applications` | `ON DELETE RESTRICT` | **Critical**: Cannot delete a placement drive if students have submitted applications. |
| `applications` | `application_status_history` | `ON DELETE CASCADE` | Stage timeline history belongs to the application. |
| `applications` | `interviews` | `ON DELETE CASCADE` | Scheduled rounds tied to application lifecycle. |
