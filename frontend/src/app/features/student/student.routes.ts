import { Routes } from '@angular/router';

export const STUDENT_ROUTES: Routes = [
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/student-dashboard.component').then(m => m.StudentDashboardComponent)
  },
  {
    path: 'profile',
    loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent)
  },
  {
    path: 'placement-drives',
    loadComponent: () => import('./placement-drives/placement-drives.component').then(m => m.PlacementDrivesComponent)
  },
  {
    path: 'placement-drives/:id',
    loadComponent: () => import('./placement-drives/placement-drive-detail.component').then(m => m.PlacementDriveDetailComponent)
  },
  {
    path: 'companies',
    loadComponent: () => import('./companies/companies.component').then(m => m.CompaniesComponent)
  },
  {
    path: 'companies/:id',
    loadComponent: () => import('./companies/company-detail.component').then(m => m.CompanyDetailComponent)
  },
  {
    path: 'applications',
    loadComponent: () => import('./applications/applications.component').then(m => m.ApplicationsComponent)
  },
  {
    path: 'interviews',
    loadComponent: () => import('./interviews/interviews.component').then(m => m.InterviewsComponent)
  },
  {
    path: 'notifications',
    loadComponent: () => import('./notifications/notifications.component').then(m => m.NotificationsComponent)
  },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings.component').then(m => m.StudentSettingsComponent)
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
