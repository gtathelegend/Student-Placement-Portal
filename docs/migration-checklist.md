# ✅ React to Angular Migration Checklist & Verification Guide
## CampusConnect – University Student Placement Portal

---

## Phase 1: Project Initialization & Tooling Setup
- [ ] Initialize modern Angular workspace with standalone template (`ng new frontend-angular --routing --style=css --ssr=false`).
- [ ] Configure `tailwind.config.js` and `postcss.config.js` with identical color tokens (`#172554`, `#4F46E5`, `#6366F1`, etc.).
- [ ] Install required modern dependencies:
  - `@angular/material` (for accessible dialogs, snackbar, and overlay utilities where needed).
  - `lucide-angular` (for icons matching `lucide-react`).
  - `chart.js` & `ng2-charts` (for high-performance canvas charts replacing Recharts).
  - `@supabase/supabase-js` (for direct Auth and Storage interaction).
- [ ] Copy shared TypeScript definitions (`src/types/index.ts`) into `src/app/shared/models/index.ts`.
- [ ] Port styling utilities and custom classes (`.btn-primary`, `.badge-*`, `.card`, etc.) to `src/styles.css`.
- [ ] Configure `app.config.ts` with `provideRouter`, `provideHttpClient`, `provideAnimationsAsync`, and `provideCharts`.

---

## Phase 2: Core Architecture, Layout & Shared Layer
- [ ] Implement `AuthService` with Angular Signals (`currentUser`, `isAuthenticated`, `userRole`).
- [ ] Implement functional route guards:
  - `auth.guard.ts` (redirects unauthenticated users to `/login`).
  - `role.guard.ts` (restricts `/student/*` to students and `/admin/*` to admins).
- [ ] Implement `AppShellComponent` with desktop sidebar and responsive mobile drawer toggle signal.
- [ ] Implement `SidebarComponent`:
  - Active route highlighting via `routerLinkActive="sidebar-link-active"`.
  - Dynamic navigation menu switching (`studentNav` vs `adminNav`).
  - Collapsible sidebar toggle on desktop.
  - User initials avatar card and logout action.
- [ ] Implement `TopbarComponent`:
  - Breadcrumb title mapping.
  - Global search input signal.
  - Notification icon with live unread badge count signal and click-outside popover.
  - Profile dropdown with navigation shortcuts and logout.
- [ ] Implement Shared Pure Pipes:
  - `LpaPipe` (`₹X LPA`).
  - `InitialsPipe` (`Vedaang Sharma` → `VS`).
  - `TimeAgoPipe` (`2h ago`, `3d ago`).
  - `StatusBadgePipe` (resolves status enum to CSS badge class).
- [ ] Implement Shared Modal Wrapper Component (`<app-modal>`).

---

## Phase 3: Authentication Views
- [ ] **Login Page** (`LoginComponent`):
  - Split-screen design with university branding and recruitment metrics graphic.
  - Reactive form with email/password validation.
  - Password visibility toggle signal.
  - One-click demo login buttons for "Demo: Student" and "Demo: Admin".
  - Toast alerts on successful login.
- [ ] **Registration Page** (`RegisterComponent`):
  - Multi-field reactive registration form with password confirmation validator.
  - Department, degree, and graduation year dropdown selects.
- [ ] **Forgot Password Page** (`ForgotPasswordComponent`):
  - Email form with loading state signal.
  - Toggle confirmation view upon submission.

---

## Phase 4: Student Portal Migration (`/student/*`)
- [ ] **Student Dashboard** (`StudentDashboardComponent`):
  - Greeting banner with date formatting.
  - 4 KPI metric cards.
  - Profile completion circular progress indicator.
  - Recommended placement drive cards with urgent deadline alerts.
  - Recent applications table with colored status badges.
  - Upcoming interview schedule cards with meeting links.
  - Department announcements list.
- [ ] **Profile Management** (`ProfileComponent`):
  - Two-column layout with student overview card and profile completion bar.
  - Inline editing for Personal Information and Academic Records.
  - Skills chips with interactive add/remove signals.
  - Projects list, certifications list, and work experience entries.
  - Resume download and file upload trigger.
- [ ] **Placement Drives** (`PlacementDrivesComponent`):
  - Live search filter by job title and company.
  - Department, job type, and minimum CGPA filters.
  - Multi-criteria sorting (deadline, package, newest).
  - Interactive bookmarking signal.
  - Drive cards with badges and CTC.
- [ ] **Placement Drive Detail** (`PlacementDriveDetailComponent`):
  - Company overview and job description.
  - Key responsibilities and required qualifications list.
  - Selection process workflow indicators.
  - Important dates schedule.
  - Modal application confirmation flow.
- [ ] **Company Directory** (`CompaniesComponent` & `CompanyDetailComponent`):
  - Grid view with company logo badges, industry tags, and placed statistics.
  - Detail page with active job openings and contact details.
- [ ] **Applications Tracker** (`ApplicationsComponent`):
  - Metric summary cards (Total, Under Review, Shortlisted, Selected).
  - Tabular list with search and status filters.
  - Application progression timeline modal (Submitted → Reviewed → Shortlisted → Interview → Decision).
- [ ] **Interviews Management** (`InterviewsComponent`):
  - List and Calendar view toggle signals.
  - Upcoming vs Completed tabs.
  - Meeting links, mode badges (Online / In-person), and feedback modal.
- [ ] **Notifications Center** (`NotificationsComponent`):
  - Category filters (Announcement, Application, Interview, Drive, Deadline).
  - Unread badge counters.
  - Individual read/unread status toggle and "Mark all as read" action.
- [ ] **Student Settings** (`StudentSettingsComponent`):
  - Tabbed settings for Account, Password, and Notification preferences.

---

## Phase 5: Administrator Portal Migration (`/admin/*`)
- [ ] **Admin Dashboard** (`AdminDashboardComponent`):
  - 6 executive metric cards with delta indicators.
  - Chart.js Line Chart: Monthly Placement Trends.
  - Chart.js Doughnut Chart: Application Status Distribution.
  - Chart.js Horizontal Bar Chart: Department-wise Placements.
  - Chart.js Bar Chart: Top Recruiting Companies.
  - Recent students and recent applications tables.
  - Quick action shortcuts.
- [ ] **Student Management** (`StudentsComponent`):
  - Searchable student table with department and graduation year filters.
  - Client-side pagination signals.
  - CSV export generator.
  - Add Student reactive modal with validation.
  - Student detail inspection modal.
- [ ] **Company Management** (`AdminCompaniesComponent`):
  - Company card grid.
  - Add/Edit company modal dialog.
  - Delete company confirmation dialog.
- [ ] **Placement Drive Management** (`AdminPlacementDrivesComponent`):
  - Active vs Inactive publish toggles.
  - Create Drive modal with departments, skills, CTC, and deadlines.
  - Delete drive confirmation dialog.
- [ ] **Application Management** (`AdminApplicationsComponent`):
  - Status filter tabs with application count badges.
  - Individual status dropdown selector.
  - Bulk selection checkboxes and bulk status update action bar.
  - Application detail modal.
- [ ] **Interview Management** (`AdminInterviewsComponent`):
  - Scheduled and completed interviews monitor across the institution.
- [ ] **Announcements Management** (`AnnouncementsComponent`):
  - Priority badges (High, Medium, Low) and audience indicators.
  - Publish/Edit announcement modal and delete confirmation.
- [ ] **Reports & Analytics** (`ReportsComponent`):
  - Performance KPIs.
  - Department comparison and company placement tables.
  - Package distribution charts.
  - PDF export trigger.
- [ ] **System Settings** (`AdminSettingsComponent`):
  - University information form, placement rules (min CGPA, backlogs, multiple offers toggle), and notification preferences.

---

## Phase 6: Visual & Functional Verification
- [ ] Visual regression verification ensuring 100% parity with React design.
- [ ] Mobile responsive drawer and touch controls tested on mobile, tablet, and desktop breakpoints.
- [ ] Form validation state verification.
- [ ] Chart resizing and tooltip hover state checks.
- [ ] Angular production build verification (`ng build --configuration production`).
