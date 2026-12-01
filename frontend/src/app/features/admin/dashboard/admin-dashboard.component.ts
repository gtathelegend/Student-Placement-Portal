import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { AdminDashboardService } from './admin-dashboard.service';
import { StatusBadgePipe } from '../../../shared/pipes/status-badge.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DatePipe,
    LucideAngularModule,
    BaseChartDirective,
    StatusBadgePipe
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Placement Overview</h2>
          <p class="text-slate-500 text-sm mt-1">Campus placement season 2026–27 · Vivekananda Global University</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <a routerLink="/admin/students" class="btn-secondary text-sm gap-1.5 no-underline">
            <lucide-icon name="user-plus" [size]="14"></lucide-icon> Add Student
          </a>
          <a routerLink="/admin/placement-drives" class="btn-primary text-sm gap-1.5 no-underline">
            <lucide-icon name="plus" [size]="14"></lucide-icon> New Drive
          </a>
        </div>
      </div>

      <!-- 6 Key Stat Cards -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <!-- 1. Total Students -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600">
              <lucide-icon name="users" [size]="18"></lucide-icon>
            </div>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().totalStudents }}</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Total Students</p>
          <p class="text-xs text-slate-400 mt-1">Registered this year</p>
        </div>

        <!-- 2. Active Companies -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-50 text-purple-600">
              <lucide-icon name="building-2" [size]="18"></lucide-icon>
            </div>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().activeCompanies }}</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Active Companies</p>
          <p class="text-xs text-slate-400 mt-1">Participating this season</p>
        </div>

        <!-- 3. Active Drives -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-indigo-50 text-indigo-600">
              <lucide-icon name="briefcase" [size]="18"></lucide-icon>
            </div>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().activeDrives }}</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Active Drives</p>
          <p class="text-xs text-slate-400 mt-1">Open for applications</p>
        </div>

        <!-- 4. Applications -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50 text-amber-600">
              <lucide-icon name="file-text" [size]="18"></lucide-icon>
            </div>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().totalApplications | number }}</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Applications</p>
          <p class="text-xs text-slate-400 mt-1">Total received</p>
        </div>

        <!-- 5. Students Placed -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-green-50 text-green-600">
              <lucide-icon name="award" [size]="18"></lucide-icon>
            </div>
            <span class="text-xs font-medium text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
              +18
            </span>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().studentsPlaced }}</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Placed</p>
          <p class="text-xs text-slate-400 mt-1">Offers confirmed</p>
        </div>

        <!-- 6. Placement Percentage -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-50 text-rose-600">
              <lucide-icon name="trending-up" [size]="18"></lucide-icon>
            </div>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ stats().placementPercentage }}%</p>
          <p class="text-xs text-slate-500 mt-0.5 font-medium">Placement %</p>
          <p class="text-xs text-slate-400 mt-1">Of registered students</p>
        </div>
      </div>

      <!-- Charts Row 1: Line Chart + Doughnut Chart -->
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <!-- Monthly Placement Trends -->
        <div class="card p-5 xl:col-span-2 flex flex-col justify-between">
          <h3 class="section-title mb-4">Monthly Placement Trends</h3>
          <div class="h-64 relative w-full">
            <canvas
              baseChart
              [data]="dashboardService.monthlyTrendsChartData()"
              [options]="dashboardService.monthlyTrendsChartOptions"
              type="line">
            </canvas>
          </div>
        </div>

        <!-- Application Status Donut -->
        <div class="card p-5 flex flex-col justify-between">
          <h3 class="section-title mb-4">Application Status</h3>
          <div class="h-44 relative w-full flex items-center justify-center">
            <canvas
              baseChart
              [data]="dashboardService.applicationStatusChartData()"
              [options]="dashboardService.applicationStatusChartOptions"
              type="doughnut">
            </canvas>
          </div>
          <div class="space-y-1.5 mt-3 pt-3 border-t border-slate-100">
            @for (item of dashboardService.applicationStatusData().slice(0, 4); track item.status) {
              <div class="flex items-center justify-between text-xs">
                <span class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full" [style.background-color]="item.color"></span>
                  <span class="text-slate-600">{{ item.status }}</span>
                </span>
                <span class="font-medium text-slate-700">{{ item.count }}</span>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Charts Row 2: Department-wise + Company-wise -->
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <!-- Department Placements -->
        <div class="card p-5 flex flex-col justify-between">
          <h3 class="section-title mb-4">Department-wise Placements</h3>
          <div class="h-56 relative w-full">
            <canvas
              baseChart
              [data]="dashboardService.departmentChartData()"
              [options]="dashboardService.departmentChartOptions"
              type="bar">
            </canvas>
          </div>
        </div>

        <!-- Top Companies -->
        <div class="card p-5 flex flex-col justify-between">
          <h3 class="section-title mb-4">Top Companies by Placements</h3>
          <div class="h-56 relative w-full">
            <canvas
              baseChart
              [data]="dashboardService.companyChartData()"
              [options]="dashboardService.companyChartOptions"
              type="bar">
            </canvas>
          </div>
        </div>
      </div>

      <!-- Tables Row: Recent Students & Recent Applications -->
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <!-- Recent Students -->
        <div class="card overflow-hidden">
          <div class="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 class="section-title">Recent Students</h3>
            <a routerLink="/admin/students" class="text-sm text-indigo-600 font-medium flex items-center gap-1 hover:text-indigo-700 no-underline">
              <span>View all</span>
              <lucide-icon name="arrow-right" [size]="13"></lucide-icon>
            </a>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full">
              <tbody class="divide-y divide-slate-50">
                @for (s of recentStudents(); track s.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <td class="table-td">
                      <div class="flex items-center gap-2">
                        <div class="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 flex-shrink-0">
                          {{ s.name[0] }}
                        </div>
                        <div>
                          <p class="text-sm font-medium text-slate-900">{{ s.name }}</p>
                          <p class="text-xs text-slate-400">{{ s.studentId }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="table-td text-xs text-slate-500">{{ s.department }}</td>
                    <td class="table-td text-xs font-semibold text-indigo-700">{{ s.cgpa }}</td>
                    <td class="table-td text-right">
                      <span class="badge" [ngClass]="getPlacementBadgeClass(s.placementStatus)">
                        {{ s.placementStatus.replace('_', ' ') }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Recent Applications -->
        <div class="card overflow-hidden">
          <div class="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 class="section-title">Recent Applications</h3>
            <a routerLink="/admin/applications" class="text-sm text-indigo-600 font-medium flex items-center gap-1 hover:text-indigo-700 no-underline">
              <span>View all</span>
              <lucide-icon name="arrow-right" [size]="13"></lucide-icon>
            </a>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full">
              <tbody class="divide-y divide-slate-50">
                @for (app of recentApplications(); track app.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <td class="table-td">
                      <p class="text-sm font-medium text-slate-900">{{ app.companyName }}</p>
                      <p class="text-xs text-slate-400">{{ app.jobTitle }}</p>
                    </td>
                    <td class="table-td text-xs text-slate-500">{{ app.appliedDate | date:'mediumDate' }}</td>
                    <td class="table-td text-right">
                      <span [ngClass]="app.status | statusBadge">{{ app.status }}</span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Quick Actions Bar -->
      <div class="card p-5">
        <h3 class="section-title mb-4">Quick Actions</h3>
        <div class="flex flex-wrap gap-3">
          <a routerLink="/admin/students" class="btn-primary text-sm gap-2 no-underline">
            <lucide-icon name="user-plus" [size]="15"></lucide-icon> Add Student
          </a>
          <a routerLink="/admin/companies" class="btn-secondary text-sm gap-2 no-underline">
            <lucide-icon name="building-2" [size]="15"></lucide-icon> Add Company
          </a>
          <a routerLink="/admin/placement-drives" class="btn-secondary text-sm gap-2 no-underline">
            <lucide-icon name="briefcase" [size]="15"></lucide-icon> Create Drive
          </a>
          <a routerLink="/admin/announcements" class="btn-secondary text-sm gap-2 no-underline">
            <lucide-icon name="megaphone" [size]="15"></lucide-icon> Publish Announcement
          </a>
          <a routerLink="/admin/reports" class="btn-secondary text-sm gap-2 no-underline">
            <lucide-icon name="trending-up" [size]="15"></lucide-icon> View Reports
          </a>
        </div>
      </div>
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  dashboardService = inject(AdminDashboardService);

  readonly stats = this.dashboardService.stats;
  readonly recentStudents = this.dashboardService.recentStudents;
  readonly recentApplications = this.dashboardService.recentApplications;

  ngOnInit(): void {
    this.dashboardService.loadDashboard().catch(() => {});
  }

  getPlacementBadgeClass(status: string): string {
    switch (status) {
      case 'placed':
        return 'badge-success';
      case 'shortlisted':
        return 'badge-warning';
      case 'applied':
        return 'badge-info';
      default:
        return 'badge-slate';
    }
  }
}
