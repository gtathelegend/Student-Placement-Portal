# CampusConnect — University Student Placement Portal

**CampusConnect** is a centralized University Student Placement & Recruitment Management Portal built for **Vivekananda Global University, Jaipur**. It replaces fragmented placement spreadsheets, scattered notices, and manual tracking with a role-secured platform connecting **students**, **company recruitment workflows**, and **placement administrators** (`placement_officer` and `admin`).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Live Links](#2-live-links)
3. [Features by User Role](#3-features-by-user-role)
4. [Technology Stack](#4-technology-stack)
5. [Architecture](#5-architecture)
6. [Database Documentation](#6-database-documentation)
7. [API Documentation](#7-api-documentation)
8. [Installation & Local Development](#8-installation--local-development)
9. [Environment Configuration](#9-environment-configuration)
10. [Testing & Build](#10-testing--build)
11. [Deployment (Vercel)](#11-deployment-vercel)
12. [Security](#12-security)
13. [Project Structure](#13-project-structure)
14. [Screenshots](#14-screenshots)
15. [Contribution & License](#15-contribution--license)

---

## 1. Project Overview

University placement seasons involve coordinating hundreds of students, multiple recruiting companies, eligibility rules (CGPA, departments, deadlines), multi-round interviews, and timely announcements. Managing these workflows through disconnected forms and chat groups leads to missed deadlines and inconsistent records.

**CampusConnect** centralizes the placement lifecycle:
- **Students** maintain verified academic profiles, skills, projects, certifications, work experience, and private resumes; discover eligible drives; apply; and track application status transitions and interview schedules.
- **Company Recruitment Workflows** are represented through verified company profiles, logo assets, structured placement drives, and multi-round interview coordination managed by the placement cell.
- **Placement Administrators & Officers** manage student records, companies, placement drives, applicant shortlisting (including bulk status updates), interview scheduling, targeted announcements, placement reports, and portal eligibility rules.

---

## 2. Live Links

| Resource | URL |
| :--- | :--- |
| **Live Frontend** | [https://campusconnect.vedaangsharma.in/](https://campusconnect.vedaangsharma.in/) |
| **Backend Health** | [https://api.campusconnect.vedaangsharma.in/health](https://api.campusconnect.vedaangsharma.in/health) |
| **Backend API Base** | `https://api.campusconnect.vedaangsharma.in/api/v1` |
| **GitHub Repository** | [https://github.com/gtathelegend/Student-Placement-Portal](https://github.com/gtathelegend/Student-Placement-Portal) |

---

## 3. Features by User Role

### Student
- **Authentication & Recovery**: Student registration with email verification (`/auth/verify-email`), login, logout, and password recovery (`/auth/forgot-password` → `/auth/reset-password`).
- **Profile Management**: Academic details (student ID, department, semester, graduation year, CGPA, 10th/12th percentages, backlogs) and automatic profile completion scoring.
- **Portfolio Sections**: Categorized skills (`skill`, `language`, `framework`, `tool`), academic/personal projects, certifications, and work experiences.
- **Resume & Avatar Storage**: Private PDF/DOC/DOCX resume upload, deletion, and short-lived signed download URLs; profile avatar upload and removal.
- **Placement Drives & Bookmarks**: Search, filter, and sort active drives; view eligibility criteria and deadlines; bookmark/unbookmark drives.
- **Applications**: Eligibility-checked application submission (duplicate prevention enforced) and status history tracking.
- **Interviews & Notifications**: View scheduled/completed interviews, mode, venue/meeting links, and feedback; read targeted announcements and notifications with unread counts.
- **Account Settings**: Update account details and change password via Supabase Auth.

### Company (Managed via Placement Cell)
- **Company Profiles & Logos**: Structured company directory entries (industry, description, website, headquarters, logo letter, and uploaded company logo image).
- **Drive & Interview Coordination**: Active placement drives linked to companies, with private recruiter contact fields (`contact_email`, `contact_person`) restricted to placement staff.

### Administrator & Placement Officer
- **Dashboard & Reports**: Live placement statistics, application status breakdowns, department-wise placement rates, monthly trends, and company-wise hire summaries.
- **Student Management**: Paginated student directory with search/filtering and CSV export.
- **Company Management**: Create, update, delete companies (with FK protection), and upload/delete company logos.
- **Placement Drive Management**: Create, edit, publish/toggle active status, and delete drives.
- **Application Management**: Review applicants, update individual application statuses, and perform bulk status updates with automatic status-history audit records.
- **Interview Management**: Schedule interviews and update interview status and feedback.
- **Announcements**: Publish, edit, and delete targeted announcements (`All`, `Students`, `Specific Department`) that fan out notifications to eligible students.
- **Portal Settings (`admin` only)**: Configure institution details and global eligibility defaults (`min_cgpa`, `max_backlogs`, etc.).

---

## 4. Technology Stack

### Frontend (`frontend/package.json`)
- **Angular**: `^19.2.0` (`@angular/cli ^19.2.27`, standalone components, Signals, Reactive Forms)
- **TypeScript**: `~5.7.2`
- **Styling**: Tailwind CSS `^3.4.19`, PostCSS `^8.5.34`, Autoprefixer `^10.7.1`
- **Reactive & Data Visualization**: RxJS `~7.8.0`, Chart.js `^4.6.2`, `ng2-charts ^8.0.0`, Lucide Angular `^1.0.0`
- **Supabase Client**: `@supabase/supabase-js ^2.119.2`
- **Testing**: Jasmine `~5.6.0`, Karma `~6.4.0` (`karma-chrome-launcher`)

### Backend (`backend/package.json`)
- **Runtime & Framework**: Node.js, Express `^5.3.0`
- **TypeScript**: `^5.7.3` (`tsx ^4.23.15` for dev/tests)
- **Supabase Client**: `@supabase/supabase-js ^2.119.2`
- **Middleware & File Handling**: `cors ^2.8.6`, `morgan ^1.12.1`, `multer ^2.5.0`, `dotenv ^16.6.1`
- **Testing**: Supertest `^7.3.2`

### Database & Infrastructure
- **Database, Auth & Storage**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, Row-Level Security (RLS)
- **Hosting**: Vercel (separate frontend SPA and backend serverless function deployments)

---

## 5. Architecture

CampusConnect separates the Angular 19 SPA from the Express 5 REST API and Supabase backend services:

```mermaid
flowchart LR
  User["Browser (Student / Officer / Admin)"]
  FE["Angular 19 Frontend\n(Vercel: campusconnect.vedaangsharma.in)"]
  BE["Express 5 API\n(Vercel: api.campusconnect.vedaangsharma.in)"]
  Auth["Supabase Auth\n(JWT, Email Verification, Recovery)"]
  DB["Supabase PostgreSQL\n(16 Tables, Triggers, RLS)"]
  Store["Supabase Storage\n(resumes, avatars, company-logos)"]

  User --> FE
  FE -->|"Auth (signIn, signUp, recovery)"| Auth
  FE -->|"HTTPS + Bearer JWT (/api/v1/*)"| BE
  BE -->|"Verify JWT"| Auth
  BE -->|"User-Scoped / Admin Queries"| DB
  BE -->|"Upload / Signed URLs / Delete"| Store
```

- **Frontend (`frontend/`)**: Handles UI rendering, client-side routing, Supabase Auth flows, and attaches the authenticated Bearer JWT to API requests via `authInterceptor`.
- **Backend (`backend/`)**: Validates Bearer JWTs via `authenticateToken`, enforces `requireRole(['admin', 'placement_officer'])` or `requireRole(['admin'])`, validates business rules and file uploads, and queries PostgreSQL/Storage.
- **Supabase**: Provides authentication, PostgreSQL persistence with triggers and RLS, and object storage buckets.

---

## 6. Database Documentation

The schema is defined across six SQL migrations in [`supabase/migrations/`](supabase/migrations):
1. `20261129000001_initial_schema.sql` — Tables, enums, constraints, indexes
2. `20261129000002_auth_triggers_and_functions.sql` — `handle_new_user()`, `recalculate_profile_completion()`, `is_admin()`, `is_placement_officer()`, `is_admin_or_officer()`, `set_updated_at()`
3. `20261129000003_business_rules_and_history.sql` — Status history logging, `prevent_role_modification()`, announcement notification broadcast
4. `20261129000004_row_level_security.sql` — RLS policies across all 16 tables
5. `20261129000005_storage_buckets_and_policies.sql` — Bucket definitions and initial policies
6. `20261129000006_storage_rls_policies.sql` — Least-privilege Storage RLS policies

### PostgreSQL Tables (16 Tables)

| Table | Purpose | Key Relationships |
| :--- | :--- | :--- |
| `profiles` | Student, placement officer, and admin accounts (`role`, academics, `resume_url`, `avatar_url`, `profile_completion`) | `id` references `auth.users(id)` |
| `skills` | Master catalog of skills and categories | Referenced by `student_skills` |
| `student_skills` | Join table linking students to skills | `student_id` → `profiles(id)`, `skill_id` → `skills(id)` |
| `student_projects` | Student project portfolio items | `student_id` → `profiles(id)` |
| `certifications` | Student certifications and credentials | `student_id` → `profiles(id)` |
| `experiences` | Student internships and work experiences | `student_id` → `profiles(id)` |
| `companies` | Recruiting companies (`logo`, `logo_url`, headquarters, staff-only contact fields) | Referenced by `placement_drives` |
| `placement_drives` | Job openings, CTC, eligibility (`min_cgpa`, `eligible_departments`), deadlines | `company_id` → `companies(id)` |
| `bookmarks` | Student-bookmarked placement drives | `student_id` → `profiles(id)`, `drive_id` → `placement_drives(id)` |
| `applications` | Student applications to drives (unique per student/drive) | `student_id` → `profiles(id)`, `drive_id` → `placement_drives(id)` |
| `application_status_history` | Audit trail of application status transitions | `application_id` → `applications(id)`, `changed_by` → `profiles(id)` |
| `interviews` | Scheduled interview rounds, mode, venue/link, and feedback | `application_id` → `applications(id)`, `student_id` → `profiles(id)`, `drive_id` → `placement_drives(id)` |
| `notifications` | User-scoped alerts for applications, interviews, and announcements | `student_id` → `profiles(id)` |
| `announcements` | Placement cell notices targeted by audience/department | `created_by` → `profiles(id)` |
| `audit_logs` | System audit records for administrative actions | `actor_id` → `profiles(id)` |
| `portal_settings` | Singleton (`id = 1`) university and placement eligibility configuration | Admin-managed |

### Storage Buckets (3 Buckets)

| Bucket | Visibility | Size Limit | Allowed MIME Types | Access Rules |
| :--- | :--- | :--- | :--- | :--- |
| `resumes` | **Private** | 5 MB | PDF, DOCX | Owner (`{student_id}/...`) and `admin`/`placement_officer` read via signed URLs; owner write/delete |
| `avatars` | Public Read | 2 MB | PNG, JPEG, WebP | Public read; authenticated owner write into `{user_id}/...` |
| `company-logos` | Public Read | 2 MB | PNG, JPEG, SVG, WebP | Public read; `admin`/`placement_officer` write/delete |

---

## 7. API Documentation

All API routes are mounted in [`backend/src/app.ts`](backend/src/app.ts) under `/api/v1` (plus `/health`).

| Mount | Auth Requirement | Representative Endpoints |
| :--- | :--- | :--- |
| `/health` | Public | `GET /health` |
| `/api/v1/auth` | Public / Bearer JWT | `POST /login`, `POST /register` (student-only), `POST /logout`, `GET /me` |
| `/api/v1/students` | Bearer JWT (Owner or Staff) | `GET /`, `GET /export/csv`, `GET/PATCH /:id`, `GET/POST/DELETE /:id/resume`, `POST/DELETE /:id/avatar`, CRUD for `/:id/skills`, `/:id/projects`, `/:id/certifications`, `/:id/experiences` |
| `/api/v1/companies` | Bearer JWT (Staff write) | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST/DELETE /:id/logo` |
| `/api/v1/drives` | Bearer JWT (Staff write) | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/toggle-active`, `POST /:id/bookmark` |
| `/api/v1/applications` | Bearer JWT (Staff status updates) | `GET /`, `GET /my`, `GET /:id`, `POST /`, `PATCH /:id/status`, `PATCH /bulk-status` |
| `/api/v1/interviews` | Bearer JWT (Staff schedule/update) | `GET /`, `GET /my`, `GET /:id`, `POST /`, `PATCH /:id` |
| `/api/v1/announcements` | Bearer JWT (Staff write) | `GET /announcements`, `POST /announcements`, `PUT /announcements/:id`, `DELETE /announcements/:id` |
| `/api/v1/notifications` | Bearer JWT (Owner scoped) | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| `/api/v1/reports` | `admin` / `placement_officer` | `GET /reports/admin-stats`, `GET /reports/department-placements`, `GET /reports/monthly-trends`, `GET /reports/company-placements` |
| `/api/v1/settings` | `admin` / `placement_officer` read; `admin` write | `GET /settings`, `PUT /settings` |

---

## 8. Installation & Local Development

### Prerequisites
- **Node.js** v18.19+ (v20 LTS recommended) and **npm**
- A **Supabase** project with the migrations in `supabase/migrations/` applied

### 1. Clone the Repository
```bash
git clone https://github.com/gtathelegend/Student-Placement-Portal.git
cd Student-Placement-Portal
```

### 2. Install Dependencies
```bash
npm install
npm install --prefix frontend
npm install --prefix backend
```

### 3. Configure Environment Files
- Copy `.env.example` to `.env` (or `backend/.env.example` to `backend/.env`) and populate your Supabase values.
- Sync frontend development environment config from `.env`:
  ```bash
  npm run env:sync
  ```
- Never commit `.env`, `backend/.env`, `frontend/src/environments/environment.development.ts`, or `frontend/src/environments/environment.prod.ts`.

### 4. Start Backend & Frontend Locally
In terminal 1 (Backend on `http://localhost:5000`):
```bash
cd backend
npm run dev
```

In terminal 2 (Frontend on `http://localhost:4200`):
```bash
npm start
```

---

## 9. Environment Configuration

Use [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), [`frontend/src/environments/environment.development.example.ts`](frontend/src/environments/environment.development.example.ts), and [`frontend/src/environments/environment.prod.example.ts`](frontend/src/environments/environment.prod.example.ts) as templates.

### Frontend Build Environment Variables
| Variable | Purpose |
| :--- | :--- |
| `SUPABASE_URL` | Public Supabase project REST URL |
| `SUPABASE_ANON_KEY` | Public Supabase publishable / anon key |

### Backend Runtime Environment Variables
| Variable | Purpose |
| :--- | :--- |
| `SUPABASE_URL` | Supabase project REST URL |
| `SUPABASE_ANON_KEY` | Supabase public anon/publishable key for user-scoped clients & JWT verification |
| `SUPABASE_SERVICE_ROLE_KEY` | **Backend-only** privileged key (never expose to frontend code or bundles) |
| `PORT` | Express server port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `FRONTEND_URL` | Allowed frontend origin(s) for CORS |

---

## 10. Testing & Build

### Frontend
```bash
# Unit tests (Karma + ChromeHeadless)
cd frontend && npx ng test --watch=false --browsers=ChromeHeadless

# Production build (requires SUPABASE_URL and SUPABASE_ANON_KEY in environment)
npm run build --prefix frontend
```
- **Last verified run**: 56 Karma unit tests passing; production build outputs to `frontend/dist/frontend/browser/`.

### Backend
```bash
cd backend

# API, RBAC, and storage unit tests
npm test

# TypeScript typecheck
npx tsc --noEmit

# Production build (outputs to backend/dist/)
npm run build
```
- **Last verified run**: 82 backend test assertions passing; `tsc --noEmit` and `npm run build` exited with code `0`.

---

## 11. Deployment (Vercel)

CampusConnect deploys as two separate Vercel projects from the same repository:

1. **Frontend Project** (`https://campusconnect.vedaangsharma.in`)
   - **Root Directory**: `frontend` (configured with root [`vercel.json`](vercel.json) and [`frontend/.npmrc`](frontend/.npmrc))
   - **Install Command**: `npm install --include=dev`
   - **Build Command**: `npm run build` (executes `node scripts/generate-prod-env.mjs && ng build`)
   - **Output Directory**: `dist/frontend/browser`
   - **SPA Rewrites**: `/(.*) -> /index.html`
   - **Vercel Env Vars**: `SUPABASE_URL`, `SUPABASE_ANON_KEY`

2. **Backend Project** (`https://api.campusconnect.vedaangsharma.in`)
   - **Root Directory**: `backend` (configured via [`backend/vercel.json`](backend/vercel.json) and [`backend/api/index.js`](backend/api/index.js))
   - **Build Command**: `npm run build` (compiles TypeScript into `backend/dist/`)
   - **Rewrites**: `/(.*) -> /api` (routes `/health` and `/api/v1/*` to `backend/api/index.js` without prefix duplication)
   - **Vercel Env Vars**: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL=https://campusconnect.vedaangsharma.in`

3. **Supabase Auth URL Configuration**:
   - **Site URL**: `https://campusconnect.vedaangsharma.in`
   - **Redirect URLs**:
     - `https://campusconnect.vedaangsharma.in/auth/reset-password`
     - `https://campusconnect.vedaangsharma.in/auth/verify-email`
     - `http://localhost:4200/auth/reset-password`
     - `http://localhost:4200/auth/verify-email`

---

## 12. Security

- **Authentication & Role Assignment**: Supabase Auth handles sign-in, email confirmation, and password recovery. Database trigger `handle_new_user()` locks public registration to `'student'`, and `prevent_role_modification()` blocks non-admin role edits.
- **Authorization & RLS**: Express routes verify Supabase Bearer JWTs via `authenticateToken`, enforce role checks (`requireRole`), and apply PostgreSQL Row-Level Security across all 16 tables.
- **CORS**: Express allows `http://localhost:4200`, `https://campusconnect.vedaangsharma.in`, and `process.env.FRONTEND_URL`.
- **Private Resumes**: Stored in the private `resumes` bucket (`5 MB` PDF/DOCX) and accessed strictly through authenticated ownership checks and short-lived signed URLs.
- **Build-Time Secret Protection**: `frontend/scripts/generate-prod-env.mjs` explicitly rejects `sb_secret` keys and JWTs with `"role": "service_role"`, preventing privileged backend keys from ever entering frontend bundles.

---

## 13. Project Structure

```text
Student-Placement-Portal/
├── backend/
│   ├── api/index.js                # Vercel serverless entry point exporting Express app
│   ├── src/
│   │   ├── config/                 # Env loader and Supabase client factories
│   │   ├── middleware/             # JWT authentication and RBAC middleware
│   │   ├── routes/                 # Express REST route modules
│   │   ├── tests/                  # Backend API, RBAC, and storage tests
│   │   ├── app.ts                  # Express application definition
│   │   └── index.ts                # Local Node HTTP server entry point
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vercel.json
├── frontend/
│   ├── public/                     # Static icons
│   ├── scripts/
│   │   └── generate-prod-env.mjs   # Build-time production environment generator
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/               # AuthService, guards, interceptors, models, SupabaseService
│   │   │   ├── features/           # Public landing, auth, student, and admin feature modules
│   │   │   ├── layouts/            # AuthLayout, StudentLayout, AdminLayout
│   │   │   └── shared/             # Shared UI components, pipes, and directives
│   │   └── environments/           # Base env and committed dev/prod templates
│   ├── .npmrc
│   ├── angular.json
│   ├── package.json
│   └── tailwind.config.js
├── supabase/
│   ├── migrations/                 # 6 PostgreSQL schema, trigger, RLS, and storage migrations
│   ├── consolidated_master_migration.sql
│   ├── config.toml
│   └── seed.sql
├── docs/                           # Architecture, schema, API contract, and audit reports
├── scripts/                        # Env sync and Supabase verification scripts
├── .env.example
├── package.json
├── vercel.json
└── README.md
```

---

## 14. Screenshots

*Screenshots are not yet committed to the repository. Add image assets under `docs/screenshots/` and link them below once captured:*

- **Public Homepage (`/`)** — *[Placeholder: Landing page hero, features, and role overview]*
- **Student Dashboard (`/student/dashboard`)** — *[Placeholder: Profile completion ring, stats, recommended drives, and upcoming interviews]*
- **Student Profile (`/student/profile`)** — *[Placeholder: Academic records, skills, projects, certifications, experience, and resume upload]*
- **Placement Drives (`/student/placement-drives`)** — *[Placeholder: Searchable, filterable drive listings and eligibility view]*
- **Admin Dashboard (`/admin/dashboard`)** — *[Placeholder: Placement overview charts, recent applications, and management navigation]*

---

## 15. Contribution & License

### Contributing
1. Fork the repository and create a feature branch from `main`.
2. Install dependencies and configure local `.env` using `.env.example` (never commit secrets or generated environment files).
3. Run `cd backend && npm test` and `cd frontend && npx ng test --watch=false --browsers=ChromeHeadless` before opening a pull request.
4. Use Conventional Commits (`feat(...)`, `fix(...)`, `docs(...)`, `test(...)`, `chore(...)`).

### License
No separate `LICENSE` file is currently present in this repository. Root [`package.json`](package.json) specifies `"license": "UNLICENSED"` (Academic Project for Vivekananda Global University, Jaipur).
