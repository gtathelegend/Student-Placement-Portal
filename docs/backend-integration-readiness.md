# CampusConnect: Backend Integration Readiness Specification

This document provides a comprehensive technical contract between the Angular 19 frontend and the upcoming Node.js/Express/TypeScript backend powered by Supabase PostgreSQL and Supabase Auth/Storage.

Companion Architectural Documents:
- **Database Schema**: [`docs/database-schema.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/database-schema.md)
- **REST API Contract**: [`docs/api-contract.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/api-contract.md)
- **Security & RLS Plan**: [`docs/security-and-rls-plan.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/security-and-rls-plan.md)

---

## 1. Existing Frontend Data Models

The frontend models defined in [`frontend/src/app/core/models/index.ts`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/frontend/src/app/core/models/index.ts) serve as the primary contract:

### 1.1 Core Entities

```typescript
export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export type PlacementStatus = 'not_placed' | 'applied' | 'shortlisted' | 'placed';

export interface Student {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  university: string;
  course: string;
  department: string;
  specialization: string;
  semester: number;
  cgpa: number;
  tenthPercent: number;
  twelfthPercent: number;
  graduationYear: number;
  skills: string[];
  programmingLanguages: string[];
  frameworks: string[];
  tools: string[];
  projects: Project[];
  certifications: Certification[];
  workExperience: WorkExperience[];
  resumeUrl?: string;
  profileCompletion: number;
  placementStatus: PlacementStatus;
  avatar?: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  description: string;
  website: string;
  headquarters: string;
  contactEmail: string;
  contactPerson: string;
  logo: string;
  opportunitiesCount: number;
  placedStudents?: number;
  avgPackage?: number;
}

export interface PlacementDrive {
  id: string;
  companyId: string;
  company: Company;
  jobTitle: string;
  jobDescription: string;
  responsibilities: string[];
  qualifications: string[];
  eligibleDepartments: string[];
  minCgpa: number;
  requiredSkills: string[];
  ctc: number; // in LPA
  location: string;
  jobType: 'Full-time' | 'Internship' | 'Part-time' | 'Contract';
  applicationDeadline: string; // ISO Date string
  openings: number;
  selectionProcess: string[];
  importantDates: { event: string; date: string }[];
  isActive: boolean;
  isBookmarked?: boolean;
  applicationsCount: number;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Rejected';

export interface ApplicationTimeline {
  stage: string;
  date?: string;
  status: 'completed' | 'current' | 'pending';
}

export interface Application {
  id: string;
  studentId: string;
  student?: Student;
  driveId: string;
  drive?: PlacementDrive;
  companyName: string;
  jobTitle: string;
  appliedDate: string;
  status: ApplicationStatus;
  lastUpdated: string;
  timeline: ApplicationTimeline[];
  notes?: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  studentId: string;
  studentName: string;
  companyName: string;
  jobTitle: string;
  round: string;
  date: string;
  time: string;
  mode: 'Online' | 'In-person' | 'Hybrid';
  meetingLink?: string;
  venue?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled';
  feedback?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'General' | 'Placement Drive' | 'Interview' | 'Important Notice';
  priority: 'High' | 'Medium' | 'Low';
  targetAudience: 'All' | 'Students' | 'Specific Department';
  publishedAt: string;
  author: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  category: 'Announcement' | 'Application' | 'Interview' | 'Drive' | 'Deadline';
  isRead: boolean;
  createdAt: string;
  link?: string;
}
```

---

## 2. Normalized Database Architecture

Refer to [`docs/database-schema.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/database-schema.md) for full SQL definitions and index specifications.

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
```

---

## 3. Critical Business Rules Enforcement

| Business Rule | Database Layer (`PostgreSQL`) | Backend API Layer (`Express.js`) | Frontend Layer (`Angular 19`) |
|---|---|---|---|
| **No Duplicate Applications** | `CONSTRAINT uq_student_drive_application UNIQUE (student_id, drive_id)` | Returns `409 Conflict: Already applied` | Button disabled with `'Applied'` badge state |
| **Drive Eligibility Enforcement** | `CHECK` constraints on drive dates and RLS insert checks | Evaluates student CGPA >= `minCgpa` and department inclusion | Displays warning badge if student does not meet criteria |
| **Application Audit Trail** | Foreign key to `application_status_history` table | Every status change automatically writes audit entry | Dynamic timeline rendering with status checks |
| **Data Retention on Deletions** | `ON DELETE RESTRICT` on companies & drives with applications | Rejects hard delete if active apps exist; suggests soft deactivation | Confirmation modal with explicit dependency check |
| **Strict Admin Provisioning** | Triggers default `role = 'student'` and blocks client override | Rejects client role mutation on profile updates | RoleGuard redirects unauthorized routes |
| **Private Resume Protection** | Private Supabase bucket with RLS policies | Generates time-limited signed URLs (1-hour expiration) | Secure download links |

---

## 4. REST API Endpoint Summary

Full endpoint specifications are provided in [`docs/api-contract.md`](file:///d:/BCA/SEM-5/A6/Student-Placement-Portal/docs/api-contract.md). Total endpoints: **28 functional REST operations**.

- **Authentication (5 endpoints)**: Login, Register, Refresh, Logout, Current User Profile.
- **Students (6 endpoints)**: Paginated search & list, profile detail, enrollment, profile update, resume upload, CSV export.
- **Companies (5 endpoints)**: Directory list, company detail with drives, create, update, delete/deactivate.
- **Placement Drives (7 endpoints)**: Search & filter, drive detail, create drive, update drive, delete drive, toggle active status, bookmark drive.
- **Applications (6 endpoints)**: Admin application overview, student application list, application detail, apply to drive, status update with timeline history, bulk status update.
- **Interviews (4 endpoints)**: Admin interview oversight, student interview calendar, schedule interview, update interview status/feedback.
- **Announcements & Notifications (7 endpoints)**: Announcement feed, publish announcement, edit announcement, delete announcement, notification inbox, mark read, mark all read.
- **Analytics & Settings (6 endpoints)**: Admin stats KPI, department placement stats, monthly trends, company rankings, get settings, update settings.

---

## 5. Mock Service Replacement Strategy

The transition from mock state to live REST services follows a non-breaking architecture:

1. **Environment Flag**:
   In `frontend/src/environments/environment.ts`:
   ```typescript
   export const environment = {
     production: false,
     apiUrl: 'http://localhost:5000/api/v1',
     useMock: false // toggle between mock store and live HTTP services
   };
   ```

2. **Interface Parity**:
   Existing feature services (`PlacementDrivesService`, `ApplicationsService`, `StudentsService`, etc.) already expose clean signals:
   ```typescript
   // Mock today:
   readonly drives = computed(() => this.store.placementDrives());

   // Live tomorrow:
   private http = inject(HttpClient);
   readonly drives = toSignal(this.http.get<PlacementDrive[]>('/api/v1/drives'), { initialValue: [] });
   ```
   Component templates and signatures require **zero modifications** when switching to live APIs.

---

## 6. Known Frontend Assumptions & Pre-Implementation Decisions

1. **Supabase Project Credentials**:
   The backend implementation phase will require `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_JWT_SECRET`.
2. **Admin Provisioning**:
   The first university administrator will be initialized via seed script: `admin@vgu.ac.in`.
3. **Optimistic UI vs Backend Latency**:
   The frontend `ToastService` and `LoadingIndicatorService` are already wired up to wrap asynchronous HTTP requests.
