import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
  },
  {
    path: 'students',
    loadComponent: () => import('./students/students.component').then(m => m.StudentsComponent)
  },
  {
    path: 'companies',
    loadComponent: () => import('./companies/admin-companies.component').then(m => m.AdminCompaniesComponent)
  },
  {
    path: 'placement-drives',
    loadComponent: () => import('./placement-drives/admin-placement-drives.component').then(m => m.AdminPlacementDrivesComponent)
  },
  {
    path: 'applications',
    loadComponent: () => import('./applications/admin-applications.component').then(m => m.AdminApplicationsComponent)
  },
  {
    path: 'interviews',
    loadComponent: () => import('./interviews/admin-interviews.component').then(m => m.AdminInterviewsComponent)
  },
  {
    path: 'announcements',
    loadComponent: () => import('./announcements/announcements.component').then(m => m.AnnouncementsComponent)
  },
  {
    path: 'reports',
    loadComponent: () => import('./reports/reports.component').then(m => m.ReportsComponent)
  },
  {
    path: 'settings',
    canActivate: [roleGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./settings/admin-settings.component').then(m => m.AdminSettingsComponent)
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
