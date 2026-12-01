# 🏗️ Angular Frontend Architecture Blueprint
## CampusConnect – Modern Angular Standalone Architecture

---

## 1. Architectural Principles

The Angular implementation adheres to modern Angular standards:

1. **Standalone Architecture**: 100% standalone components, directives, and pipes (`standalone: true`). No `NgModule` wrappers.
2. **Signal-Driven Reactivity**: Leveraging `signal()`, `computed()`, and `effect()` for localized component state and shared UI indicators (search terms, filter criteria, notification counts).
3. **RxJS for Asynchronous Data**: RxJS Observables and operators (`switchMap`, `debounceTime`, `catchError`) used in services and HTTP client layers, exposed to components via `toSignal()` or direct subscriptions.
4. **Functional Routing & Guards**: Modern functional route guards (`authGuard`, `roleGuard`) with lazy-loaded route segments (`loadComponent`, `loadChildren`).
5. **Strictly-Typed Reactive Forms**: Standardizing on `FormBuilder`, `FormGroup`, and typed controls for all user interactions.
6. **Framework-Agnostic Tailwind Styling**: Full reuse of existing design tokens, typography, and card components.
7. **Native Angular Icons**: Utilizing `lucide-angular` to render identical iconography with native SVG performance.
8. **Responsive Canvas Charts**: Utilizing `chart.js` + `ng2-charts` for dashboard and reporting visualizations.

---

## 2. Target Directory & File Structure

```
src/
├── app/
│   ├── app.config.ts                      # Application providers (Router, HttpClient, Animations, Lucide, Charts)
│   ├── app.routes.ts                      # Root routes & lazy-loaded feature paths
│   ├── app.component.ts                   # Root host component (<router-outlet />)
│   │
│   ├── core/                              # Singleton services, interceptors, guards, layout
│   │   ├── guards/
│   │   │   ├── auth.guard.ts              # Protects authenticated routes
│   │   │   └── role.guard.ts              # Enforces 'student' vs 'admin' permissions
│   │   ├── interceptors/
│   │   │   ├── auth.interceptor.ts        # Appends Bearer JWT to outgoing requests
│   │   │   └── error.interceptor.ts       # Global HTTP error handler & toast alerts
│   │   ├── services/
│   │   │   ├── auth.service.ts            # Signal-based user state, login, logout
│   │   │   ├── student.service.ts         # Profile, applications, student dashboard
│   │   │   ├── drive.service.ts           # Placement drives, search/filter, bookmarks
│   │   │   ├── company.service.ts         # Company directory, openings
│   │   │   ├── interview.service.ts       # Interviews listing & scheduling
│   │   │   ├── notification.service.ts    # Notification stream & unread counts
│   │   │   ├── announcement.service.ts    # Campus announcements
│   │   │   ├── analytics.service.ts       # Admin charts & reporting aggregates
│   │   │   └── toast.service.ts           # UI toast alert manager
│   │   └── layout/
│   │       ├── app-shell/                 # Main application shell with sidebar & topbar
│   │       │   ├── app-shell.component.ts
│   │       │   └── app-shell.component.html
│   │       ├── sidebar/                   # Collapsible responsive sidebar
│   │       │   ├── sidebar.component.ts
│   │       │   └── sidebar.component.html
│   │       └── topbar/                    # Top navigation bar with live search & badges
│   │           ├── topbar.component.ts
│   │           └── topbar.component.html
│   │
│   ├── shared/                            # Reusable UI components, pipes, directives
│   │   ├── components/
│   │   │   ├── stat-card/                 # Metric card with icon, title, value, badge
│   │   │   ├── modal/                     # Accessible modal dialog wrapper
│   │   │   ├── badge/                     # Colored status badge (Success, Warning, Danger, Info)
│   │   │   ├── search-bar/                # Debounced search input
│   │   │   └── empty-state/               # Consistent empty data placeholder
│   │   ├── pipes/
│   │   │   ├── lpa.pipe.ts                # Formats numeric CTC to '₹X LPA'
│   │   │   ├── initials.pipe.ts           # Extracts uppercase initials from full names
│   │   │   ├── time-ago.pipe.ts           # Converts ISO timestamps to relative time ('2h ago')
│   │   │   └── status-badge.pipe.ts       # Resolves status string to CSS badge classes
│   │   ├── directives/
│   │   │   └── click-outside.directive.ts # Handles closing dropdowns on outside clicks
│   │   └── models/
│   │       └── index.ts                   # Exported TypeScript interfaces
│   │
│   └── features/                          # Feature modules (Lazy-loaded standalone components)
│       ├── auth/
│       │   ├── login/
│       │   ├── register/
│       │   └── forgot-password/
│       │
│       ├── student/
│       │   ├── dashboard/
│       │   ├── profile/
│       │   ├── placement-drives/
│       │   │   ├── drive-list/
│       │   │   └── drive-detail/
│       │   ├── companies/
│       │   │   ├── company-list/
│       │   │   └── company-detail/
│       │   ├── applications/
│       │   ├── interviews/
│       │   ├── notifications/
│       │   └── settings/
│       │
│       └── admin/
│           ├── dashboard/
│           ├── students/
│           ├── companies/
│           ├── placement-drives/
│           ├── applications/
│           ├── interviews/
│           ├── announcements/
│           ├── reports/
│           └── settings/
│
├── assets/                                # Static images, icons, and SVG logos
└── styles.css                             # Tailwind CSS root directives & utility styles
```

---

## 3. Angular Routing Architecture & Route Tree

```typescript
// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AppShellComponent } from './core/layout/app-shell/app-shell.component';

export const routes: Routes = [
  // Public Auth Routes
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },

  // Student Protected Routes
  {
    path: 'student',
    component: AppShellComponent,
    canActivate: [authGuard, roleGuard],
    data: { role: 'student' },
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/student/dashboard/student-dashboard.component').then(m => m.StudentDashboardComponent) },
      { path: 'profile', loadComponent: () => import('./features/student/profile/profile.component').then(m => m.ProfileComponent) },
      { path: 'placement-drives', loadComponent: () => import('./features/student/placement-drives/drive-list/placement-drives.component').then(m => m.PlacementDrivesComponent) },
      { path: 'placement-drives/:id', loadComponent: () => import('./features/student/placement-drives/drive-detail/placement-drive-detail.component').then(m => m.PlacementDriveDetailComponent) },
      { path: 'companies', loadComponent: () => import('./features/student/companies/company-list/companies.component').then(m => m.CompaniesComponent) },
      { path: 'companies/:id', loadComponent: () => import('./features/student/companies/company-detail/company-detail.component').then(m => m.CompanyDetailComponent) },
      { path: 'applications', loadComponent: () => import('./features/student/applications/applications.component').then(m => m.ApplicationsComponent) },
      { path: 'interviews', loadComponent: () => import('./features/student/interviews/interviews.component').then(m => m.InterviewsComponent) },
      { path: 'notifications', loadComponent: () => import('./features/student/notifications/notifications.component').then(m => m.NotificationsComponent) },
      { path: 'settings', loadComponent: () => import('./features/student/settings/student-settings.component').then(m => m.StudentSettingsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // Administrator Protected Routes
  {
    path: 'admin',
    component: AppShellComponent,
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' },
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
      { path: 'students', loadComponent: () => import('./features/admin/students/students.component').then(m => m.StudentsComponent) },
      { path: 'companies', loadComponent: () => import('./features/admin/companies/admin-companies.component').then(m => m.AdminCompaniesComponent) },
      { path: 'placement-drives', loadComponent: () => import('./features/admin/placement-drives/admin-placement-drives.component').then(m => m.AdminPlacementDrivesComponent) },
      { path: 'applications', loadComponent: () => import('./features/admin/applications/admin-applications.component').then(m => m.AdminApplicationsComponent) },
      { path: 'interviews', loadComponent: () => import('./features/admin/interviews/admin-interviews.component').then(m => m.AdminInterviewsComponent) },
      { path: 'announcements', loadComponent: () => import('./features/admin/announcements/announcements.component').then(m => m.AnnouncementsComponent) },
      { path: 'reports', loadComponent: () => import('./features/admin/reports/reports.component').then(m => m.ReportsComponent) },
      { path: 'settings', loadComponent: () => import('./features/admin/settings/admin-settings.component').then(m => m.AdminSettingsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // Fallback
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];
```

---

## 4. State Management with Angular Signals

The architecture replaces React's `useState` and `useContext` with Angular Signals:

```typescript
// Example: Core Authentication Service with Signals
@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSignal = signal<User | null>(this.getInitialUser());
  
  // Public read-only signals
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUserSignal());
  readonly userRole = computed(() => this.currentUserSignal()?.role ?? null);
  readonly userInitials = computed(() => {
    const name = this.currentUserSignal()?.name || '';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  });

  login(email: string, password: string): Observable<boolean> {
    // Authenticates and updates currentUserSignal
  }

  logout(): void {
    this.currentUserSignal.set(null);
    localStorage.removeItem('cc_user');
  }
}
```

---

## 5. Chart.js & Icon Configurations

### Chart.js Provider Setup
```typescript
// app.config.ts
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideCharts(withDefaultRegisterables())
  ]
};
```

### Lucide Angular Icons
Registered globally or imported individually per standalone component:
```typescript
import { LucideAngularModule, Briefcase, Building2, Users, FileText, Bell, Settings, LogOut, CheckCircle2 } from 'lucide-angular';

@Component({
  standalone: true,
  imports: [LucideAngularModule],
  // ...
})
```
