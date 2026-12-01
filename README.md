# 🎓 CampusConnect – University Student Placement Portal

**CampusConnect** is an enterprise-grade University Placement & Recruitment Management platform engineered for higher education institutions. Designed for students, placement officers, and university administrators to manage end-to-end recruitment drives, company listings, student profiles, job applications, interview schedules, notifications, and real-time placement analytics.

The application is built on a modern **Angular 19** standalone frontend architecture with a robust **Supabase PostgreSQL** database foundation and planned **Node.js/Express** backend services.

---

## 🌟 Technology Stack

### Frontend (`frontend/`)
- **Framework:** Angular 19 (Standalone Components, Signals, Router, Control Flow Syntax `@if`/`@for`)
- **Language:** TypeScript 5.7
- **Reactive State:** Angular Signals (`signal`, `computed`, `effect`) & RxJS 7.8
- **Forms:** Angular Reactive Forms with strong validation
- **Styling:** Tailwind CSS 3.4 with custom theme tokens
- **UI & Icons:** Lucide Angular (`lucide-angular`), Angular CDK / Angular Material
- **Data Visualization:** Chart.js 4.6 & `ng2-charts` 8.0
- **Testing:** Jasmine 5.6 & Karma with Headless Chrome

### Database (`supabase/`)
- **Database Engine:** PostgreSQL 15+ (via Supabase)
- **Migrations:** 5 production SQL migration scripts
- **Security:** Granular Row-Level Security (RLS) policies on all tables
- **Business Logic:** PostgreSQL triggers for profile completion calculation, application status history, and updated timestamps
- **Storage:** Supabase Storage buckets for student resumes, company logos, and transcripts
- **Seed Data:** Comprehensive idempotent mock data in `supabase/seed.sql`

### Backend Services (Planned Architecture)
- **Runtime:** Node.js / Express
- **Specification:** 28 REST API endpoints defined in [`docs/api-contract.md`](docs/api-contract.md)
- **Authentication:** Supabase Auth / JWT verification

---

## 🚀 Key Features

### 👨‍🎓 Student Portal
- **Dashboard:** Dynamic personalized welcome banner, 4 live stat cards (Opportunities, Applications, Shortlisted, Interviews), circular SVG profile completion ring, missing info checklist, recommended drives, recent applications table, upcoming interviews, and department announcements.
- **My Profile:** Comprehensive 2-column layout covering Personal Info, Academic Records (CGPA, 10th/12th, Semester), categorized skill chips (Technical, Languages, Frameworks, Tools) with interactive additions/removal, project cards, certifications, work experiences, and resume upload/download preview.
- **Placement Drives:** Job board with search, filters (department, job type, min CGPA), sorting (deadline, package, newest), bookmarking, deadline countdowns, and full drive details view with requirements, eligibility criteria, and modal application submission.
- **Company Directory:** Grid view of participating companies (Google, Microsoft, Amazon, TCS, Infosys, Accenture, Deloitte, Wipro, Flipkart, Zoho) with industry filters, company profiles, placed student statistics, and active openings.
- **My Applications:** Visual tracker with summary cards, tabular list, status badges, and full step-by-step application progress timeline (*Submitted → Under Review → Shortlisted → Interview Scheduled → Decision*).
- **Interviews:** List and calendar toggle view, upcoming vs. completed tabs, meeting links, interview mode (Online / In-person), date, time, and feedback modal.
- **Notifications:** Category filters (Announcements, Applications, Interviews, Drives, Deadlines), unread badge counters, toggle read/unread status, and "Mark all as read".
- **Settings:** Profile configuration, password updater, notification toggles for Email/SMS/Push.

### 🏛️ Administrator Portal
- **Executive Dashboard:** Key placement statistics (Total Students, Companies, Drives, Applications, Offers, Placement Rate %), interactive Chart.js charts (Monthly Placement Trends, Application Status Donut, Department-wise Placement Bars, Top Recruiting Companies), recent activity feeds, and quick action shortcuts.
- **Student Management:** Searchable, filterable student table by department and graduation year with pagination, CSV export, Add Student modal with reactive validation, and detailed view modal.
- **Company Management:** Complete directory with Add Company, Edit Company, and Delete Company modal dialogs with confirmations.
- **Placement Drive Management:** Publishing and unpublishing controls, deletion confirmation, creation modal with eligibility criteria, compensation in LPA, departments, and deadlines.
- **Application Management:** Global application tracker with individual status transitions, bulk selection and bulk status updates, applicant info previews, and interview scheduling prompts.
- **Interview Hub:** Overview of scheduled vs. completed interview rounds across all students with mode badges and meeting details.
- **Announcements:** Broadcast management with categories (General, Placement Drive, Interview, Notice), priority tags (High, Medium, Low), audience targeting, and publishing dialogs.
- **Reports & Analytics:** In-depth placement reporting with year and department filters, metric badges, department comparison tables, company package analytics, and PDF export preview.
- **System Settings:** University information, placement season eligibility rules (min CGPA, backlogs, multiple offers allowance), notification settings, and administrator account details.

---

## 🎨 Design System & Palette

- **Primary Navy:** `#172554`
- **Primary Indigo:** `#4F46E5`
- **Secondary Indigo:** `#6366F1`
- **Background:** `#F8FAFC`
- **Card Background:** `#FFFFFF`
- **Primary Text:** `#0F172A`
- **Secondary Text:** `#64748B`
- **Border:** `#E2E8F0`
- **Accent Colors:** Green (`#16A34A`), Amber (`#F59E0B`), Red (`#DC2626`), Blue (`#2563EB`)
- **Typography:** Plus Jakarta Sans (Headings) & Inter (Body)
- **Icons:** Lucide Angular

---

## 🔑 Demo Accounts

Use the one-click demo login buttons on the login screen or manually enter:

| Role | Email | Password |
|---|---|---|
| **Student (Default)** | `vedaang.sharma@vgu.edu.in` | `demo123` |
| **Administrator** | `admin@vgu.edu.in` | `demo123` |

*Note: Any standard university email address can also be used to explore the student portal in mock mode.*

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js:** v18.19.0 or higher (v20+ LTS recommended)
- **npm:** v9.0.0 or higher
- **Supabase CLI:** (Optional, for local PostgreSQL database)

### 2. Install Frontend Dependencies
```bash
npm install --prefix frontend
```

### 3. Run Development Server
```bash
# Using root orchestrator
npm start

# Or directly in frontend
cd frontend
npm start
```
The application will launch at `http://localhost:4200/`.

### 4. Build for Production
```bash
npm run build
```
Compiled production bundles are output to `frontend/dist/frontend/browser/`.

### 5. Run Unit Tests
```bash
npm test
```
Executes Karma unit test suite using Chrome Headless.

---

## 🗄️ Database Setup (Supabase / PostgreSQL)

CampusConnect includes a production-grade PostgreSQL database schema inside `supabase/`:

1. **Start Supabase Local Stack:**
   ```bash
   npx supabase start
   ```

2. **Apply Migrations and Seed Data:**
   ```bash
   npx supabase db reset
   ```

3. **Database Architecture:**
   - `supabase/migrations/20261129000001_initial_schema.sql` — Enums, tables, foreign keys, and indexes.
   - `supabase/migrations/20261129000002_auth_triggers_and_functions.sql` — Auth user synchronization and profile completion triggers.
   - `supabase/migrations/20261129000003_business_rules_and_history.sql` — Application status audit trail and timestamps.
   - `supabase/migrations/20261129000004_row_level_security.sql` — Role-based RLS policies for students and admins.
   - `supabase/migrations/20261129000005_storage_buckets_and_policies.sql` — Storage buckets and upload permissions.
   - `supabase/seed.sql` — Comprehensive initial seed dataset.

---

## 📂 Project Structure

```
Student-Placement-Portal/
├── docs/                                # Technical Architecture & Integration Guides
│   ├── api-contract.md                  # Complete 28 REST Endpoint Specification
│   ├── backend-integration-readiness.md # Backend architectural readiness report
│   ├── database-schema.md               # PostgreSQL schema design & relationships
│   ├── database-setup-guide.md          # Setup instructions for Supabase
│   ├── frontend-architecture.md         # Angular 19 architectural blueprint
│   ├── project-cleanup-audit.md         # React removal audit & file inventory
│   ├── rls-policy-audit.md              # Row-Level Security policy analysis
│   └── sql-migration-audit.md           # Migration static SQL audit
├── frontend/                            # Angular 19 Production Frontend
│   ├── public/                          # Static assets (favicon.svg, favicon.ico)
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/                    # Auth, Guards, Interceptors, Models, Services, Mock Store
│   │   │   ├── layouts/                 # AuthLayout, StudentLayout, AdminLayout
│   │   │   ├── features/
│   │   │   │   ├── auth/                # Login, Register, Forgot Password
│   │   │   │   ├── student/             # Dashboard, Profile, Drives, Companies, Applications, etc.
│   │   │   │   └── admin/               # Dashboard, Students, Companies, Drives, Reports, etc.
│   │   │   ├── shared/                  # Shared UI components, pipes, and directives
│   │   │   ├── app.component.ts         # Root standalone component
│   │   │   ├── app.config.ts            # Application providers & router configuration
│   │   │   └── app.routes.ts            # Lazy-loaded route definitions
│   │   ├── environments/                # Environment configurations (dev, prod)
│   │   ├── index.html                   # Master HTML5 entry point
│   │   ├── main.ts                      # Angular bootstrap entrypoint
│   │   └── styles.css                   # Global styles & Tailwind CSS directives
│   ├── angular.json                     # Angular CLI build configuration
│   ├── package.json                     # Frontend dependencies
│   ├── tailwind.config.js               # Tailwind design tokens & breakpoints
│   └── tsconfig.json                    # TypeScript compiler configuration
├── supabase/                            # Supabase Database Configuration
│   ├── migrations/                      # 5 SQL migration files
│   ├── config.toml                      # Supabase local environment config
│   └── seed.sql                         # Database seed records
├── .gitignore                           # Git ignore specifications
├── package.json                         # Root project workspace orchestrator
└── README.md                            # Project documentation
```

---

## 📄 License
Academic Project – Developed for Vivekananda Global University placement ecosystem.
